"""Notification serializers for MIKANDA API."""

from rest_framework import serializers
from .models import Notification


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = [
            'id', 'notification_type', 'title', 'message',
            'is_read', 'read_at', 'demarche', 'predossier', 'created_at',
        ]
        read_only_fields = ['created_at']
