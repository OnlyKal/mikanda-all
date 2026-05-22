"""
Administrative guidance (Demarches) models for MIKANDA platform
"""

import uuid

from django.conf import settings
from django.db import models
from django.utils.translation import gettext_lazy as _
from django.core.validators import URLValidator


class Province(models.Model):
    """RDC Provinces"""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=200, verbose_name=_('Nom'))
    name_ln = models.CharField(max_length=200, blank=True, verbose_name=_('Nom en Lingala'))
    name_en = models.CharField(max_length=200, blank=True, verbose_name=_('Nom en Anglais'))
    name_sw = models.CharField(max_length=200, blank=True, verbose_name=_('Nom en Swahili'))
    code = models.CharField(max_length=10, unique=True, verbose_name=_('Code'))
    capital = models.CharField(max_length=200, verbose_name=_('Capitale'))
    is_active = models.BooleanField(default=True)

    class Meta:
        verbose_name = _('Province')
        verbose_name_plural = _('Provinces')
        ordering = ['name']

    def __str__(self):
        return self.name


class City(models.Model):
    """Cities in RDC"""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    province = models.ForeignKey(Province, on_delete=models.CASCADE, related_name='cities')
    name = models.CharField(max_length=200, verbose_name=_('Nom'))
    name_ln = models.CharField(max_length=200, blank=True, verbose_name=_('Nom en Lingala'))
    name_en = models.CharField(max_length=200, blank=True, verbose_name=_('Nom en Anglais'))
    name_sw = models.CharField(max_length=200, blank=True, verbose_name=_('Nom en Swahili'))
    is_active = models.BooleanField(default=True)

    class Meta:
        verbose_name = _('Ville')
        verbose_name_plural = _('Villes')
        ordering = ['name']

    def __str__(self):
        return f"{self.name}, {self.province.name}"


class Category(models.Model):
    """Categories of administrative procedures"""
    
    name = models.CharField(
        max_length=100,
        unique=True,
        verbose_name=_('Nom de la catégorie')
    )
    name_ln = models.CharField(
        max_length=100,
        blank=True,
        verbose_name=_('Nom en Lingala')
    )
    name_en = models.CharField(
        max_length=100,
        blank=True,
        verbose_name=_('Nom en Anglais')
    )
    name_sw = models.CharField(
        max_length=100,
        blank=True,
        verbose_name=_('Nom en Swahili')
    )
    
    description = models.TextField(verbose_name=_('Description'))
    slug = models.SlugField(unique=True)
    icon = models.CharField(max_length=50, blank=True, help_text=_('Icône FontAwesome'))
    image = models.ImageField(
        upload_to='categories/images/',
        blank=True,
        null=True,
        verbose_name=_('Image de catégorie')
    )
    
    order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        verbose_name = _('Catégorie')
        verbose_name_plural = _('Catégories')
        ordering = ['order', 'name']
    
    def __str__(self):
        return self.name


class Demarche(models.Model):
    """Administrative procedures and guidance"""
    
    STATUS_CHOICES = (
        ('published', _('Publié')),
        ('draft', _('Brouillon')),
        ('archived', _('Archivé')),
    )
    
    DIFFICULTY_CHOICES = (
        ('easy', _('Facile')),
        ('medium', _('Moyen')),
        ('complex', _('Complexe')),
    )

    RELIABILITY_CHOICES = (
        ('verified', _('Vérifié')),
        ('unverified', _('Non vérifié')),
        ('outdated', _('Obsolète')),
    )
    
    title = models.CharField(
        max_length=200,
        verbose_name=_('Titre')
    )
    title_ln = models.CharField(
        max_length=200,
        blank=True,
        verbose_name=_('Titre en Lingala')
    )
    title_en = models.CharField(
        max_length=200,
        blank=True,
        verbose_name=_('Titre en Anglais')
    )
    title_sw = models.CharField(
        max_length=200,
        blank=True,
        verbose_name=_('Titre en Swahili')
    )
    
    slug = models.SlugField(unique=True)
    
    description = models.TextField(verbose_name=_('Description'))
    description_ln = models.TextField(blank=True)
    description_en = models.TextField(blank=True)
    description_sw = models.TextField(blank=True)

    objective = models.TextField(
        blank=True,
        verbose_name=_('Objectif'),
        help_text=_('Objectif de la démarche')
    )
    objective_ln = models.TextField(blank=True)
    objective_en = models.TextField(blank=True)
    objective_sw = models.TextField(blank=True)

    use_case = models.TextField(
        blank=True,
        verbose_name=_('Cas d\'utilisation'),
        help_text=_('Dans quels cas cette démarche est nécessaire')
    )
    use_case_ln = models.TextField(blank=True)
    use_case_en = models.TextField(blank=True)
    use_case_sw = models.TextField(blank=True)
    
    category = models.ForeignKey(
        Category,
        on_delete=models.SET_NULL,
        null=True,
        related_name='demarches'
    )

    city = models.ForeignKey(
        City,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='demarches',
        verbose_name=_('Ville')
    )
    
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='draft'
    )
    
    difficulty = models.CharField(
        max_length=20,
        choices=DIFFICULTY_CHOICES,
        default='medium'
    )

    reliability_status = models.CharField(
        max_length=20,
        choices=RELIABILITY_CHOICES,
        default='verified',
        verbose_name=_('Statut de fiabilité')
    )
    
    estimated_time = models.CharField(
        max_length=50,
        blank=True,
        help_text=_('Temps estimé pour accomplir la démarche')
    )
    
    cost = models.CharField(
        max_length=100,
        blank=True,
        help_text=_('Coûts approximatifs')
    )

    official_cost = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        null=True,
        blank=True,
        verbose_name=_('Coût officiel'),
        help_text=_('Coût officiel de la démarche auprès de l\'administration')
    )

    accompaniment_price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        null=True,
        blank=True,
        verbose_name=_('Prix de l\'accompagnement'),
        help_text=_('Prix pour bénéficier d\'un accompagnement expert sur cette démarche')
    )

    administration = models.CharField(
        max_length=300,
        blank=True,
        verbose_name=_('Administration'),
        help_text=_('Service administratif en charge')
    )

    schedule = models.CharField(
        max_length=200,
        blank=True,
        verbose_name=_('Horaires'),
        help_text=_('Horaires d\'ouverture du service')
    )
    
    thumbnail = models.ImageField(
        upload_to='demarches/thumbnails/',
        blank=True,
        null=True
    )
    
    views_count = models.PositiveIntegerField(default=0)
    is_featured = models.BooleanField(
        default=False,
        help_text=_('Afficher en avant sur la page d\'accueil')
    )
    
    published_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        verbose_name = _('Démarche')
        verbose_name_plural = _('Démarches')
        ordering = ['-published_at', '-created_at']
        indexes = [
            models.Index(fields=['slug']),
            models.Index(fields=['category']),
            models.Index(fields=['status']),
            models.Index(fields=['-views_count']),
        ]
    
    def __str__(self):
        return self.title
    
    def increment_views(self):
        self.views_count += 1
        self.save(update_fields=['views_count'])


class DemarcheStep(models.Model):
    """Steps within a demarche"""
    
    demarche = models.ForeignKey(
        Demarche,
        on_delete=models.CASCADE,
        related_name='steps'
    )
    
    step_number = models.PositiveIntegerField()
    title = models.CharField(max_length=200)
    title_ln = models.CharField(max_length=200, blank=True)
    title_en = models.CharField(max_length=200, blank=True)
    title_sw = models.CharField(max_length=200, blank=True)
    
    description = models.TextField()
    description_ln = models.TextField(blank=True)
    description_en = models.TextField(blank=True)
    description_sw = models.TextField(blank=True)
    
    documents_needed = models.TextField(
        blank=True,
        help_text=_('Documents needed for this step')
    )

    location = models.CharField(
        max_length=300,
        blank=True,
        verbose_name=_('Lieu'),
        help_text=_('Lieu où effectuer cette étape')
    )

    step_duration = models.CharField(
        max_length=100,
        blank=True,
        verbose_name=_('Délai de l\'étape'),
        help_text=_('Temps estimé pour cette étape')
    )
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        verbose_name = _('Étape de démarche')
        verbose_name_plural = _('Étapes de démarche')
        ordering = ['demarche', 'step_number']
        unique_together = ['demarche', 'step_number']
    
    def __str__(self):
        return f"{self.demarche.title} - Étape {self.step_number}"

# Alias for serializers
Step = DemarcheStep


class DemarcheResource(models.Model):
    """External resources, links, and contacts for demarche"""
    
    RESOURCE_TYPE_CHOICES = (
        ('link', _('Lien externe')),
        ('contact', _('Contact')),
        ('document', _('Document')),
        ('phone', _('Téléphone')),
        ('email', _('Email')),
    )
    
    demarche = models.ForeignKey(
        Demarche,
        on_delete=models.CASCADE,
        related_name='resources'
    )
    
    resource_type = models.CharField(
        max_length=20,
        choices=RESOURCE_TYPE_CHOICES
    )
    
    title = models.CharField(max_length=200)
    content = models.TextField()
    url = models.URLField(blank=True, validators=[URLValidator()])
    
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        verbose_name = _('Ressource de démarche')
        verbose_name_plural = _('Ressources de démarche')
    
    def __str__(self):
        return f"{self.demarche.title} - {self.title}"


class RequiredDocument(models.Model):
    """Required documents for a demarche."""

    demarche = models.ForeignKey(
        Demarche,
        on_delete=models.CASCADE,
        related_name='required_documents'
    )
    order = models.PositiveIntegerField(default=0)
    name = models.CharField(max_length=200)
    name_ln = models.CharField(max_length=200, blank=True)
    name_en = models.CharField(max_length=200, blank=True)
    name_sw = models.CharField(max_length=200, blank=True)
    description = models.TextField(blank=True)
    description_ln = models.TextField(blank=True)
    description_en = models.TextField(blank=True)
    description_sw = models.TextField(blank=True)
    is_mandatory = models.BooleanField(default=True)
    copies_needed = models.PositiveIntegerField(default=1)
    must_be_certified = models.BooleanField(default=False)

    class Meta:
        verbose_name = _('Document requis')
        verbose_name_plural = _('Documents requis')
        ordering = ['order', 'name']

    def __str__(self):
        return f"{self.demarche.title} - {self.name}"


class FAQ(models.Model):
    """Frequently asked questions for a demarche."""

    demarche = models.ForeignKey(
        Demarche,
        on_delete=models.CASCADE,
        related_name='faqs'
    )
    order = models.PositiveIntegerField(default=0)
    question = models.CharField(max_length=255)
    question_ln = models.CharField(max_length=255, blank=True)
    question_en = models.CharField(max_length=255, blank=True)
    question_sw = models.CharField(max_length=255, blank=True)
    answer = models.TextField()
    answer_ln = models.TextField(blank=True)
    answer_en = models.TextField(blank=True)
    answer_sw = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        verbose_name = _('FAQ')
        verbose_name_plural = _('FAQs')
        ordering = ['order', 'question']

    def __str__(self):
        return f"{self.demarche.title} - {self.question}"


class SubmissionLocation(models.Model):
    """Submission locations (lieux de dépôt) for a demarche."""

    demarche = models.ForeignKey(
        Demarche,
        on_delete=models.CASCADE,
        related_name='submission_locations'
    )
    order = models.PositiveIntegerField(default=0)
    name = models.CharField(max_length=200, verbose_name=_('Nom du lieu'))
    name_ln = models.CharField(max_length=200, blank=True)
    name_en = models.CharField(max_length=200, blank=True)
    name_sw = models.CharField(max_length=200, blank=True)
    address = models.TextField(blank=True, verbose_name=_('Adresse'))
    commune = models.CharField(max_length=100, blank=True, verbose_name=_('Commune'))
    city = models.CharField(max_length=100, blank=True, verbose_name=_('Ville'))
    phone = models.CharField(max_length=50, blank=True, verbose_name=_('Téléphone'))
    opening_hours = models.CharField(
        max_length=200, blank=True,
        verbose_name=_('Heures d\'ouverture')
    )
    latitude = models.DecimalField(
        max_digits=10, decimal_places=7,
        null=True, blank=True,
        verbose_name=_('Latitude')
    )
    longitude = models.DecimalField(
        max_digits=10, decimal_places=7,
        null=True, blank=True,
        verbose_name=_('Longitude')
    )
    landmark = models.CharField(
        max_length=300, blank=True,
        verbose_name=_('Point de repère')
    )

    class Meta:
        verbose_name = _('Lieu de dépôt')
        verbose_name_plural = _('Lieux de dépôt')
        ordering = ['order', 'name']

    def __str__(self):
        return f"{self.demarche.title} - {self.name}"


class CommonMistake(models.Model):
    """Common mistakes (erreurs fréquentes) for a demarche."""

    demarche = models.ForeignKey(
        Demarche,
        on_delete=models.CASCADE,
        related_name='common_mistakes'
    )
    order = models.PositiveIntegerField(default=0)
    title = models.CharField(max_length=300, verbose_name=_('Titre'))
    title_ln = models.CharField(max_length=300, blank=True)
    title_en = models.CharField(max_length=300, blank=True)
    title_sw = models.CharField(max_length=300, blank=True)
    description = models.TextField(verbose_name=_('Description'))
    description_ln = models.TextField(blank=True)
    description_en = models.TextField(blank=True)
    description_sw = models.TextField(blank=True)

    class Meta:
        verbose_name = _('Erreur fréquente')
        verbose_name_plural = _('Erreurs fréquentes')
        ordering = ['order']

    def __str__(self):
        return f"{self.demarche.title} - {self.title}"


class Assistance(models.Model):
    """Assistance contacts and links for a demarche."""

    demarche = models.ForeignKey(
        Demarche,
        on_delete=models.CASCADE,
        related_name='assistances'
    )
    contact = models.CharField(max_length=200, blank=True, verbose_name=_('Contact'))
    email = models.EmailField(blank=True, verbose_name=_('Email'))
    useful_links = models.TextField(
        blank=True,
        verbose_name=_('Liens utiles'),
        help_text=_('Un lien par ligne')
    )
    related_documents = models.TextField(
        blank=True,
        verbose_name=_('Documents liés'),
        help_text=_('Documents supplémentaires utiles')
    )

    class Meta:
        verbose_name = _('Assistance')
        verbose_name_plural = _('Assistances')

    def __str__(self):
        return f"{self.demarche.title} - Assistance"


class DemarcheUpdate(models.Model):
    """Update history (mises à jour) for a demarche."""

    demarche = models.ForeignKey(
        Demarche,
        on_delete=models.CASCADE,
        related_name='updates'
    )
    description = models.TextField(verbose_name=_('Description de la mise à jour'))
    updated_at = models.DateTimeField(auto_now_add=True, verbose_name=_('Date de mise à jour'))

    class Meta:
        verbose_name = _('Mise à jour')
        verbose_name_plural = _('Mises à jour')
        ordering = ['-updated_at']

    def __str__(self):
        return f"{self.demarche.title} - {self.updated_at:%Y-%m-%d}"


class DemarcheHistory(models.Model):
    """User history of demarches consulted/started."""

    STATUS_CHOICES = (
        ('consulted', _('Consultée')),
        ('in_progress', _('En cours')),
        ('completed', _('Terminée')),
        ('abandoned', _('Abandonnée')),
    )

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='demarche_history'
    )
    demarche = models.ForeignKey(
        Demarche,
        on_delete=models.CASCADE,
        related_name='user_history'
    )
    started_at = models.DateTimeField(auto_now_add=True, verbose_name=_('Date de début'))
    completed_at = models.DateTimeField(null=True, blank=True, verbose_name=_('Date de fin'))
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='consulted'
    )

    class Meta:
        verbose_name = _('Historique de démarche')
        verbose_name_plural = _('Historiques de démarches')
        ordering = ['-started_at']
        unique_together = ['user', 'demarche']

    def __str__(self):
        return f"{self.user} - {self.demarche.title} ({self.status})"
