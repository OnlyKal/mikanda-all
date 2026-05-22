"""
Signal handlers for automatic notification creation.
Handles events like PreDossier creation, status changes, etc.
"""

from django.db.models.signals import post_save, post_delete
from django.dispatch import receiver
from django.utils import timezone
from notifications.models import Notification
from predossiers.models import PreDossier, PreDossierDocument
from demarches.models import Demarche


@receiver(post_save, sender=PreDossier)
def notify_predossier_event(sender, instance, created, update_fields, **kwargs):
    """
    Create notifications for PreDossier events:
    - Created
    - Status changed
    """
    
    if created:
        # Notification pour création
        Notification.objects.create(
            user=instance.user,
            notification_type='info',
            title=f"Pré-dossier créé: {instance.title[:100]}",
            message=(
                f"Votre pré-dossier pour \"{instance.demarche.title}\" "
                f"a été créé avec succès. Référence: {instance.reference_number}"
            ),
            predossier=instance
        )
    
    elif update_fields and 'status' in update_fields:
        # Notification pour changement de status
        old_instance = PreDossier.objects.filter(pk=instance.pk).values('status').first()
        if old_instance and old_instance['status'] != instance.status:
            status_messages = {
                'not_started': 'Non commencé',
                'in_progress': 'En cours',
                'documents_ready': 'Documents prêts',
                'submitted': 'Soumis',
                'completed': 'Complété ✓',
                'cancelled': 'Annulé',
            }
            
            old_status = old_instance['status']
            new_status = instance.status
            
            # Ne créer que si vraiment un changement
            if old_status != new_status:
                Notification.objects.create(
                    user=instance.user,
                    notification_type='update',
                    title=f"Statut mis à jour: {status_messages.get(new_status, new_status)}",
                    message=(
                        f"Votre pré-dossier \"{instance.title[:50]}\" "
                        f"est maintenant: {status_messages.get(new_status, new_status).lower()}"
                    ),
                    predossier=instance
                )


@receiver(post_save, sender=PreDossierDocument)
def notify_predossier_document_event(sender, instance, created, update_fields, **kwargs):
    """
    Create notifications for PreDossierDocument events:
    - Uploaded
    - Verified
    - Rejected
    """
    
    if created:
        # Document ajouté
        Notification.objects.create(
            user=instance.predossier.user,
            notification_type='info',
            title="Document ajouté",
            message=(
                f"Document \"{instance.title}\" a été ajouté à votre pré-dossier. "
                f"Statut: {instance.get_status_display()}"
            ),
            predossier=instance.predossier
        )
    
    elif update_fields and 'status' in update_fields:
        # Document status changé
        status_notifications = {
            'uploaded': ('success', '✓ Document uploadé', 'Votre document a bien été reçu.'),
            'verified': ('success', '✓ Document vérifié', 'Votre document a été approuvé.'),
            'rejected': ('alert', '⚠️ Document rejeté', 'Votre document doit être ré-uploadé. Veuillez vérifier les critères.'),
        }
        
        if instance.status in status_notifications:
            notif_type, title, msg = status_notifications[instance.status]
            Notification.objects.create(
                user=instance.predossier.user,
                notification_type=notif_type,
                title=title,
                message=f"{msg} (Document: {instance.title})",
                predossier=instance.predossier
            )
