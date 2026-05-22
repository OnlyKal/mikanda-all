"""Document models for MIKANDA platform."""

import uuid

from django.conf import settings
from django.db import models
from django.utils.translation import gettext_lazy as _


class DocumentTemplate(models.Model):
    """Templates for generating PDF documents."""

    TEMPLATE_TYPES = [
        ('form', _('Formulaire')),
        ('letter', _('Lettre')),
        ('certificate', _('Certificat')),
        ('declaration', _('Déclaration')),
        ('receipt', _('Reçu')),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=200, verbose_name=_('Nom'))
    name_fr = models.CharField(max_length=200, verbose_name=_('Nom (français)'))
    name_ln = models.CharField(max_length=200, blank=True, verbose_name=_('Nom (lingala)'))
    name_en = models.CharField(max_length=200, blank=True, verbose_name=_('Nom (anglais)'))
    description = models.TextField(blank=True, verbose_name=_('Description'))

    template_type = models.CharField(
        max_length=20,
        choices=TEMPLATE_TYPES,
        default='form',
        verbose_name=_('Type de template'),
    )
    demarche = models.ForeignKey(
        'demarches.Demarche',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='document_templates',
    )
    fields_schema = models.JSONField(
        default=dict,
        blank=True,
        help_text=_('Schéma JSON des champs du formulaire'),
    )
    template_file = models.FileField(
        upload_to='documents/templates/',
        blank=True,
        null=True,
    )
    is_active = models.BooleanField(default=True)
    is_premium = models.BooleanField(default=False)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = _('Template de document')
        verbose_name_plural = _('Templates de documents')
        ordering = ['name']

    def __str__(self):
        return self.name_fr or self.name


class GeneratedDocument(models.Model):
    """User-generated documents from templates."""

    STATUS_CHOICES = [
        ('draft', _('Brouillon')),
        ('generated', _('Généré')),
        ('downloaded', _('Téléchargé')),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='generated_documents',
    )
    template = models.ForeignKey(
        DocumentTemplate,
        on_delete=models.CASCADE,
        related_name='generated_documents',
    )
    title = models.CharField(max_length=200, verbose_name=_('Titre'))
    filled_data = models.JSONField(default=dict, verbose_name=_('Données remplies'))
    generated_file = models.FileField(
        upload_to='documents/generated/',
        blank=True,
        null=True,
    )
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='draft',
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = _('Document généré')
        verbose_name_plural = _('Documents générés')
        ordering = ['-created_at']

    def __str__(self):
        return self.title


class Checklist(models.Model):
    """User checklist for a demarche."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='checklists',
    )
    demarche = models.ForeignKey(
        'demarches.Demarche',
        on_delete=models.CASCADE,
        related_name='checklists',
    )
    is_completed = models.BooleanField(default=False)
    completed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = _('Checklist')
        verbose_name_plural = _('Checklists')
        ordering = ['-created_at']
        unique_together = ['user', 'demarche']

    def __str__(self):
        return f"Checklist - {self.demarche.title}"

    @property
    def progress(self):
        total = self.items.count()
        if total == 0:
            return 0
        checked = self.items.filter(is_checked=True).count()
        return int((checked / total) * 100)


class ChecklistItem(models.Model):
    """Individual item in a checklist."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    checklist = models.ForeignKey(
        Checklist,
        on_delete=models.CASCADE,
        related_name='items',
    )
    title = models.CharField(max_length=300, verbose_name=_('Titre'))
    description = models.TextField(blank=True, verbose_name=_('Description'))
    order = models.PositiveIntegerField(default=0)
    is_checked = models.BooleanField(default=False)
    checked_at = models.DateTimeField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = _('Élément de checklist')
        verbose_name_plural = _('Éléments de checklist')
        ordering = ['order']

    def __str__(self):
        return self.title
