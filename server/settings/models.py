"""Settings models for MIKANDA platform."""

import uuid

from django.db import models
from django.utils.translation import gettext_lazy as _


class Ministry(models.Model):
    """Government ministries."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=300, verbose_name=_('Nom'))
    name_ln = models.CharField(max_length=300, blank=True, verbose_name=_('Nom (lingala)'))
    name_en = models.CharField(max_length=300, blank=True, verbose_name=_('Nom (anglais)'))
    abbreviation = models.CharField(max_length=50, blank=True, verbose_name=_('Abréviation'))
    description = models.TextField(blank=True, verbose_name=_('Description'))
    website = models.URLField(blank=True)
    phone = models.CharField(max_length=50, blank=True)
    email = models.EmailField(blank=True)
    address = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = _('Ministère')
        verbose_name_plural = _('Ministères')
        ordering = ['name']

    def __str__(self):
        return self.name


class Partner(models.Model):
    """Advertising partners (cybers, agencies, printing services, etc.)."""

    CATEGORY_CHOICES = [
        ('cyber', _('Cyber café')),
        ('agency', _('Agence')),
        ('printing', _('Imprimerie')),
        ('legal', _('Service juridique')),
        ('transport', _('Transport')),
        ('other', _('Autre')),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=200, verbose_name=_('Nom'))
    category = models.CharField(max_length=20, choices=CATEGORY_CHOICES, verbose_name=_('Catégorie'))
    description = models.TextField(blank=True, verbose_name=_('Description'))
    logo = models.ImageField(upload_to='partners/logos/', blank=True, null=True, verbose_name=_('Logo'))
    website = models.URLField(blank=True)
    phone = models.CharField(max_length=50, blank=True)
    email = models.EmailField(blank=True)
    address = models.TextField(blank=True, verbose_name=_('Adresse'))
    city = models.CharField(max_length=100, blank=True, verbose_name=_('Ville'))
    commune = models.CharField(max_length=100, blank=True, verbose_name=_('Commune'))
    latitude = models.DecimalField(max_digits=10, decimal_places=7, null=True, blank=True)
    longitude = models.DecimalField(max_digits=10, decimal_places=7, null=True, blank=True)

    # Advertising
    is_featured = models.BooleanField(default=False, verbose_name=_('Mis en avant'))
    is_verified = models.BooleanField(default=False, verbose_name=_('Vérifié'))
    banner_image = models.ImageField(upload_to='partners/banners/', blank=True, null=True, verbose_name=_('Bannière'))
    promo_text = models.CharField(max_length=200, blank=True, verbose_name=_('Texte promotionnel'))

    # Services offered
    services = models.TextField(blank=True, verbose_name=_('Services proposés'),
                                help_text=_('Un service par ligne'))
    opening_hours = models.CharField(max_length=200, blank=True, verbose_name=_('Horaires'))
    landmark = models.CharField(max_length=300, blank=True, verbose_name=_('Repère'),
                                help_text=_('Point de repère pour localiser le partenaire'))

    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = _('Partenaire')
        verbose_name_plural = _('Partenaires')
        ordering = ['-is_featured', '-is_verified', 'name']

    def __str__(self):
        return f"{self.name} ({self.get_category_display()})"


class ServiceBooking(models.Model):
    """Booking for partner services or related services."""

    STATUS_CHOICES = [
        ('pending', _('En attente')),
        ('confirmed', _('Confirmé')),
        ('completed', _('Terminé')),
        ('cancelled', _('Annulé')),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        'users.User',
        on_delete=models.CASCADE,
        related_name='bookings',
        verbose_name=_('Utilisateur'),
    )
    partner = models.ForeignKey(
        Partner,
        on_delete=models.CASCADE,
        related_name='bookings',
        verbose_name=_('Partenaire'),
    )
    demarche = models.ForeignKey(
        'demarches.Demarche',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='bookings',
        verbose_name=_('Démarche liée'),
    )

    service_type = models.CharField(max_length=200, verbose_name=_('Type de service'))
    description = models.TextField(blank=True, verbose_name=_('Description'))
    scheduled_date = models.DateField(verbose_name=_('Date'))
    scheduled_time = models.TimeField(verbose_name=_('Heure'))
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    notes = models.TextField(blank=True, verbose_name=_('Notes'))
    reference_code = models.CharField(max_length=20, unique=True, blank=True, verbose_name=_('Code de référence'))

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = _('Réservation')
        verbose_name_plural = _('Réservations')
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.reference_code} - {self.service_type}"

    def save(self, *args, **kwargs):
        if not self.reference_code:
            import random
            import string
            self.reference_code = 'MK-' + ''.join(random.choices(string.ascii_uppercase + string.digits, k=8))
        super().save(*args, **kwargs)


class ChatbotFAQ(models.Model):
    """Pre-defined chatbot questions and answers for guided assistance."""

    TOPIC_CHOICES = [
        ('general', _('Général')),
        ('documents', _('Documents')),
        ('procedures', _('Procédures')),
        ('locations', _('Localisation')),
        ('costs', _('Coûts')),
        ('delays', _('Délais')),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    topic = models.CharField(max_length=20, choices=TOPIC_CHOICES, verbose_name=_('Sujet'))
    question = models.CharField(max_length=300, verbose_name=_('Question'))
    question_ln = models.CharField(max_length=300, blank=True, verbose_name=_('Question (lingala)'))
    question_en = models.CharField(max_length=300, blank=True, verbose_name=_('Question (anglais)'))
    answer = models.TextField(verbose_name=_('Réponse'))
    answer_ln = models.TextField(blank=True, verbose_name=_('Réponse (lingala)'))
    answer_en = models.TextField(blank=True, verbose_name=_('Réponse (anglais)'))
    keywords = models.CharField(max_length=500, blank=True, verbose_name=_('Mots-clés'),
                                help_text=_('Mots-clés séparés par des virgules'))
    related_demarche = models.ForeignKey(
        'demarches.Demarche',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='chatbot_faqs',
        verbose_name=_('Démarche liée'),
    )

    order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = _('FAQ Chatbot')
        verbose_name_plural = _('FAQ Chatbot')
        ordering = ['topic', 'order']

    def __str__(self):
        return self.question[:80]


class Testimonial(models.Model):
    """User testimonials displayed on the landing page."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=100, verbose_name=_('Nom'))
    role = models.CharField(max_length=150, verbose_name=_('Rôle/Profession'),
                            help_text=_('Ex: Entrepreneuse, Kinshasa'))
    quote = models.TextField(verbose_name=_('Témoignage'))
    avatar = models.ImageField(upload_to='testimonials/', blank=True, null=True, verbose_name=_('Photo'))
    rating = models.PositiveSmallIntegerField(default=5, verbose_name=_('Note'),
                                               help_text=_('Note de 1 à 5'))
    
    is_active = models.BooleanField(default=True, verbose_name=_('Actif'))
    order = models.PositiveIntegerField(default=0, verbose_name=_('Ordre'))
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = _('Témoignage')
        verbose_name_plural = _('Témoignages')
        ordering = ['order', '-created_at']

    def __str__(self):
        return f"{self.name} - {self.role}"


class AppSettings(models.Model):
    """Application-wide settings (singleton)."""

    app_name = models.CharField(max_length=100, default='MIKANDA')
    app_version = models.CharField(max_length=20, default='1.0.0')
    maintenance_mode = models.BooleanField(default=False)
    contact_email = models.EmailField(blank=True)
    admin_email = models.EmailField(blank=True, verbose_name=_('Email administration'),
                                    help_text=_('Email pour recevoir les notifications (notes, rappels, etc.)'))
    contact_phone = models.CharField(max_length=50, blank=True)
    about_text = models.TextField(blank=True)
    terms_url = models.URLField(blank=True)
    privacy_url = models.URLField(blank=True)
    usd_to_cdf_rate = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=2850,
        verbose_name=_('Taux USD vers CDF'),
        help_text=_('Utilisé côté backend pour convertir les paiements CDF. Exemple: 2850.'),
    )

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = _('Paramètre application')
        verbose_name_plural = _('Paramètres application')

    def __str__(self):
        return f"{self.app_name} v{self.app_version}"

    @classmethod
    def get_settings(cls):
        obj, _ = cls.objects.get_or_create(pk=1)
        return obj
