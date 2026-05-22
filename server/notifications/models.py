"""Notification models for MIKANDA platform."""

import uuid

from django.conf import settings
from django.db import models
from django.utils.translation import gettext_lazy as _


class Notification(models.Model):
    """User notifications."""

    NOTIFICATION_TYPES = [
        ('info', _('Information')),
        ('reminder', _('Rappel')),
        ('update', _('Mise à jour')),
        ('alert', _('Alerte')),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='notifications',
    )
    notification_type = models.CharField(
        max_length=20,
        choices=NOTIFICATION_TYPES,
        default='info',
    )
    title = models.CharField(max_length=200, verbose_name=_('Titre'))
    message = models.TextField(verbose_name=_('Message'))
    is_read = models.BooleanField(default=False)
    read_at = models.DateTimeField(null=True, blank=True)

    demarche = models.ForeignKey(
        'demarches.Demarche',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='notifications',
    )
    predossier = models.ForeignKey(
        'predossiers.PreDossier',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='notifications',
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = _('Notification')
        verbose_name_plural = _('Notifications')
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.title} - {self.user}"
