"""Pre-dossier models for MIKANDA platform."""

import uuid

from django.conf import settings
from django.db import models
from django.utils.translation import gettext_lazy as _


class PreDossier(models.Model):
    """Pre-dossier for tracking user's administrative procedures."""

    STATUS_CHOICES = [
        ('not_started', _('Non commencé')),
        ('pending', _('En attente')),
        ('in_progress', _('En cours')),
        ('documents_ready', _('Documents prêts')),
        ('submitted', _('Soumis')),
        ('completed', _('Terminé')),
        ('cancelled', _('Annulé')),
        ('accompaniment_accepted_unpaid', _('Accompagnement accepté – Non payé')),
        ('awaiting_payment', _('Attente de paiement')),
    ]

    PRIORITY_CHOICES = [
        ('low', _('Basse')),
        ('medium', _('Moyenne')),
        ('high', _('Haute')),
        ('urgent', _('Urgente')),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='predossiers',
    )
    demarche = models.ForeignKey(
        'demarches.Demarche',
        on_delete=models.CASCADE,
        related_name='predossiers',
    )
    title = models.CharField(max_length=300, verbose_name=_('Titre'))
    reference_number = models.CharField(
        max_length=50,
        blank=True,
        unique=True,
        verbose_name=_('Numéro de référence'),
    )
    status = models.CharField(
        max_length=30,
        choices=STATUS_CHOICES,
        default='not_started',
    )
    priority = models.CharField(
        max_length=20,
        choices=PRIORITY_CHOICES,
        default='medium',
    )
    notes = models.TextField(blank=True, verbose_name=_('Notes'))
    target_date = models.DateField(null=True, blank=True, verbose_name=_('Date cible'))

    started_at = models.DateTimeField(null=True, blank=True)
    submitted_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = _('Pré-dossier')
        verbose_name_plural = _('Pré-dossiers')
        ordering = ['-created_at']

    def __str__(self):
        return self.title

    def save(self, *args, **kwargs):
        if not self.reference_number:
            self.reference_number = f'PD-{uuid.uuid4().hex[:8].upper()}'
        super().save(*args, **kwargs)


class PreDossierDocument(models.Model):
    """Document attached to a pre-dossier."""

    STATUS_CHOICES = [
        ('pending', _('En attente')),
        ('uploaded', _('Téléchargé')),
        ('verified', _('Vérifié')),
        ('rejected', _('Rejeté')),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    predossier = models.ForeignKey(
        PreDossier,
        on_delete=models.CASCADE,
        related_name='documents',
    )
    required_document = models.ForeignKey(
        'demarches.RequiredDocument',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='predossier_documents',
    )
    title = models.CharField(max_length=300, verbose_name=_('Titre'))
    file = models.FileField(
        upload_to='predossiers/documents/',
        blank=True,
        null=True,
    )
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='pending',
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = _('Document de pré-dossier')
        verbose_name_plural = _('Documents de pré-dossier')
        ordering = ['title']

    def __str__(self):
        return self.title


class PreDossierNote(models.Model):
    """Timeline notes for a pre-dossier."""

    NOTE_TYPES = [
        ('progress', _('Progrès')),
        ('reminder', _('Rappel')),
        ('note', _('Note')),
        ('payment', _('Paiement')),
        ('admin', _('Administration')),
        ('accompaniment', _('Accompagnement')),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    predossier = models.ForeignKey(
        PreDossier,
        on_delete=models.CASCADE,
        related_name='timeline_notes',
    )
    note_type = models.CharField(
        max_length=20,
        choices=NOTE_TYPES,
        default='note',
    )
    content = models.TextField(verbose_name=_('Contenu'))
    is_admin_note = models.BooleanField(default=False, verbose_name=_('Note admin'))
    created_by_admin = models.BooleanField(default=False, verbose_name=_('Créé par admin'))
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = _('Note de pré-dossier')
        verbose_name_plural = _('Notes de pré-dossier')
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.predossier.title} - {self.content[:50]}"


class Appointment(models.Model):
    """Appointment for a pre-dossier."""

    STATUS_CHOICES = [
        ('scheduled', _('Planifié')),
        ('confirmed', _('Confirmé')),
        ('completed', _('Terminé')),
        ('cancelled', _('Annulé')),
        ('missed', _('Manqué')),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    predossier = models.ForeignKey(
        PreDossier,
        on_delete=models.CASCADE,
        related_name='appointments',
    )
    title = models.CharField(max_length=200, verbose_name=_('Titre'))
    description = models.TextField(blank=True)
    location = models.CharField(max_length=300, blank=True, verbose_name=_('Lieu'))
    scheduled_date = models.DateField(verbose_name=_('Date'))
    scheduled_time = models.TimeField(verbose_name=_('Heure'))
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='scheduled',
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = _('Rendez-vous')
        verbose_name_plural = _('Rendez-vous')
        ordering = ['scheduled_date', 'scheduled_time']

    def __str__(self):
        return f"{self.title} - {self.scheduled_date}"


class AccompanimentRequest(models.Model):
    """Request for expert accompaniment on a pre-dossier."""

    STATUS_CHOICES = [
        ('pending', _('En attente')),
        ('approved', _('Approuvée')),
        ('awaiting_payment', _('Attente de paiement')),
        ('in_progress', _('En cours')),
        ('completed', _('Terminée')),
        ('rejected', _('Rejetée')),
        ('cancelled', _('Annulée')),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    predossier = models.OneToOneField(
        PreDossier,
        on_delete=models.CASCADE,
        related_name='accompaniment_request',
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='accompaniment_requests',
    )
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='pending',
    )
    message = models.TextField(
        blank=True,
        verbose_name=_('Message de demande'),
        help_text=_('Précisions sur votre situation ou vos besoins'),
    )
    estimated_cost = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        null=True,
        blank=True,
        verbose_name=_('Coût estimé'),
    )
    reason_for_rejection = models.TextField(
        blank=True,
        verbose_name=_('Raison du rejet'),
    )

    requested_at = models.DateTimeField(auto_now_add=True)
    approved_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    # Payment tracking
    payment_phone = models.CharField(
        max_length=20,
        blank=True,
        verbose_name=_('Téléphone de paiement'),
    )
    payment_amount = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        null=True,
        blank=True,
        verbose_name=_('Montant payé'),
    )
    payment_reference = models.CharField(
        max_length=100,
        blank=True,
        verbose_name=_('Référence de paiement'),
    )
    payment_order_number = models.CharField(
        max_length=120,
        blank=True,
        verbose_name=_('Numéro de commande FlexPay'),
    )
    payment_currency = models.CharField(
        max_length=3,
        blank=True,
        verbose_name=_('Devise de paiement'),
    )
    payment_status = models.CharField(
        max_length=20,
        blank=True,
        verbose_name=_('Statut de paiement'),
    )
    paid_at = models.DateTimeField(
        null=True,
        blank=True,
        verbose_name=_('Date de paiement'),
    )

    class Meta:
        verbose_name = _('Demande d\'accompagnement')
        verbose_name_plural = _('Demandes d\'accompagnement')
        ordering = ['-requested_at']

    def __str__(self):
        return f"Accompagnement - {self.predossier.title} ({self.status})"
