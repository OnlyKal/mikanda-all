from django.db import models
from django.conf import settings
from django.core.validators import FileExtensionValidator
import uuid
import os


def business_logo_path(instance, filename):
    """Génère un chemin unique pour le logo de l'entreprise"""
    ext = filename.split('.')[-1]
    filename = f"{uuid.uuid4()}.{ext}"
    return os.path.join('directory', 'logos', filename)


def post_media_path(instance, filename):
    """Génère un chemin unique pour les médias des posts"""
    ext = filename.split('.')[-1]
    filename = f"{uuid.uuid4()}.{ext}"
    return os.path.join('directory', 'posts', filename)


class BusinessCategory(models.Model):
    """Catégories/Secteurs d'activité"""
    name = models.CharField(max_length=100, verbose_name="Nom du secteur")
    slug = models.SlugField(unique=True)
    icon = models.CharField(max_length=50, blank=True, help_text="Nom de l'icône (ex: FiBriefcase)")
    description = models.TextField(blank=True, verbose_name="Description")
    is_active = models.BooleanField(default=True)
    order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Secteur d'activité"
        verbose_name_plural = "Secteurs d'activité"
        ordering = ['order', 'name']

    def __str__(self):
        return self.name


class Business(models.Model):
    """Entreprise dans l'annuaire"""
    STATUS_CHOICES = [
        ('pending', 'En attente de validation'),
        ('approved', 'Approuvée'),
        ('rejected', 'Rejetée'),
        ('suspended', 'Suspendue'),
    ]

    # Informations de base
    name = models.CharField(max_length=200, verbose_name="Nom de l'entreprise")
    slug = models.SlugField(unique=True, blank=True)
    logo = models.ImageField(
        upload_to=business_logo_path,
        blank=True,
        null=True,
        verbose_name="Logo",
        validators=[FileExtensionValidator(allowed_extensions=['jpg', 'jpeg', 'png', 'gif', 'webp'])]
    )
    category = models.ForeignKey(
        BusinessCategory,
        on_delete=models.SET_NULL,
        null=True,
        related_name='businesses',
        verbose_name="Secteur d'activité"
    )
    description = models.TextField(verbose_name="Description détaillée")
    short_description = models.CharField(max_length=300, blank=True, verbose_name="Description courte")

    # Coordonnées
    email = models.EmailField(blank=True, verbose_name="Email")
    phone = models.CharField(max_length=20, blank=True, verbose_name="Téléphone")
    website = models.URLField(blank=True, verbose_name="Site web")
    address = models.TextField(blank=True, verbose_name="Adresse")
    city = models.CharField(max_length=100, blank=True, verbose_name="Ville")

    # Réseaux sociaux
    facebook = models.URLField(blank=True, verbose_name="Facebook")
    instagram = models.URLField(blank=True, verbose_name="Instagram")
    linkedin = models.URLField(blank=True, verbose_name="LinkedIn")
    twitter = models.URLField(blank=True, verbose_name="Twitter/X")

    # Gestion
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='businesses',
        verbose_name="Propriétaire"
    )
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending', verbose_name="Statut")
    is_featured = models.BooleanField(default=False, verbose_name="Mise en avant")
    views_count = models.PositiveIntegerField(default=0, verbose_name="Nombre de vues")

    # Dates
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Entreprise"
        verbose_name_plural = "Entreprises"
        ordering = ['-is_featured', '-created_at']

    def __str__(self):
        return self.name

    def save(self, *args, **kwargs):
        if not self.slug:
            from django.utils.text import slugify
            base_slug = slugify(self.name)
            slug = base_slug
            counter = 1
            while Business.objects.filter(slug=slug).exclude(pk=self.pk).exists():
                slug = f"{base_slug}-{counter}"
                counter += 1
            self.slug = slug
        super().save(*args, **kwargs)


class BusinessPost(models.Model):
    """Publication d'une entreprise"""
    business = models.ForeignKey(
        Business,
        on_delete=models.CASCADE,
        related_name='posts',
        verbose_name="Entreprise"
    )
    title = models.CharField(max_length=200, verbose_name="Titre du post")
    description = models.TextField(verbose_name="Description")
    is_active = models.BooleanField(default=True, verbose_name="Actif")
    views_count = models.PositiveIntegerField(default=0, verbose_name="Nombre de vues")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Publication"
        verbose_name_plural = "Publications"
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.business.name} - {self.title}"


class PostMedia(models.Model):
    """Fichiers attachés à un post (max 3)"""
    MEDIA_TYPE_CHOICES = [
        ('image', 'Image'),
        ('video', 'Vidéo'),
        ('pdf', 'PDF'),
    ]

    post = models.ForeignKey(
        BusinessPost,
        on_delete=models.CASCADE,
        related_name='media_files',
        verbose_name="Publication"
    )
    file = models.FileField(
        upload_to=post_media_path,
        verbose_name="Fichier",
        validators=[FileExtensionValidator(
            allowed_extensions=['jpg', 'jpeg', 'png', 'gif', 'webp', 'mp4', 'webm', 'mov', 'pdf']
        )]
    )
    media_type = models.CharField(max_length=10, choices=MEDIA_TYPE_CHOICES, verbose_name="Type")
    caption = models.CharField(max_length=200, blank=True, verbose_name="Légende")
    order = models.PositiveSmallIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Média"
        verbose_name_plural = "Médias"
        ordering = ['order', 'created_at']

    def __str__(self):
        return f"{self.post.title} - {self.media_type}"

    def save(self, *args, **kwargs):
        # Déterminer automatiquement le type de média via MIME type + extension fallback
        if self.file:
            import mimetypes
            mime_type = getattr(self.file, 'content_type', None)
            if not mime_type:
                mime_type, _ = mimetypes.guess_type(self.file.name)
            
            if mime_type:
                if mime_type.startswith('image/'):
                    self.media_type = 'image'
                elif mime_type.startswith('video/'):
                    self.media_type = 'video'
                elif mime_type == 'application/pdf':
                    self.media_type = 'pdf'
            
            # Fallback to extension if MIME detection failed
            if not self.media_type:
                ext = self.file.name.split('.')[-1].lower()
                if ext in ['jpg', 'jpeg', 'png', 'gif', 'webp']:
                    self.media_type = 'image'
                elif ext in ['mp4', 'webm', 'mov']:
                    self.media_type = 'video'
                elif ext == 'pdf':
                    self.media_type = 'pdf'
        super().save(*args, **kwargs)
