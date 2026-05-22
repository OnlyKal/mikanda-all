"""
Comprehensive test suite for Mikanda notification system.
Tests all notification types, edge cases, and real-time behavior.
"""

import pytest
from django.test import TestCase, Client
from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework.test import APIClient
from rest_framework import status

from notifications.models import Notification
from predossiers.models import PreDossier, PreDossierDocument
from demarches.models import Demarche, Category, RequiredDocument
from datetime import datetime

User = get_user_model()


class NotificationSignalTests(TestCase):
    """Test automatic notification creation via signals."""
    
    def setUp(self):
        """Create test fixtures."""
        self.user = User.objects.create_user('testuser', 'test@test.com', 'testpass123')
        self.category = Category.objects.create(
            name='Test Category',
            slug='test-category',
            description='Test category description'
        )
        self.demarche = Demarche.objects.create(
            title='Test Demarche',
            slug='test-demarche',
            description='Test demarche description',
            category=self.category,
            status='published'
        )
        self.required_doc = RequiredDocument.objects.create(
            demarche=self.demarche,
            name='Test Document',
            is_mandatory=True
        )
    
    def test_notification_on_predossier_create(self):
        """Test: Notification created when PreDossier is created."""
        initial_count = Notification.objects.count()
        
        predossier = PreDossier.objects.create(
            user=self.user,
            demarche=self.demarche,
            title='Test PreDossier',
            priority='high'
        )
        
        # Verify notification was created
        self.assertEqual(
            Notification.objects.count(),
            initial_count + 1,
            "Notification should be created on PreDossier creation"
        )
        
        notification = Notification.objects.latest('created_at')
        self.assertEqual(notification.user, self.user)
        self.assertEqual(notification.notification_type, 'info')
        self.assertIn('créé', notification.title.lower())
        self.assertEqual(notification.predossier, predossier)
        self.assertFalse(notification.is_read)
        self.assertIsNone(notification.read_at)
    
    def test_notification_on_status_change(self):
        """Test: Notification created when PreDossier status changes."""
        predossier = PreDossier.objects.create(
            user=self.user,
            demarche=self.demarche,
            title='Test PreDossier',
            status='not_started'
        )
        
        # Clear initial notification
        Notification.objects.filter(predossier=predossier).delete()
        initial_count = Notification.objects.count()
        
        # Change status
        predossier.status = 'in_progress'
        predossier.save(update_fields=['status'])
        
        # Verify notification was created
        self.assertEqual(
            Notification.objects.count(),
            initial_count + 1,
            "Notification should be created on status change"
        )
        
        notification = Notification.objects.latest('created_at')
        self.assertEqual(notification.notification_type, 'update')
        self.assertIn('statut', notification.title.lower())
    
    def test_no_duplicate_notifications(self):
        """Test: No duplicate notifications on repeated saves."""
        predossier = PreDossier.objects.create(
            user=self.user,
            demarche=self.demarche,
            title='Test PreDossier'
        )
        
        initial_count = Notification.objects.filter(predossier=predossier).count()
        
        # Save multiple times without changing status
        predossier.save()
        predossier.save()
        
        # Should not create new notifications
        final_count = Notification.objects.filter(predossier=predossier).count()
        self.assertEqual(initial_count, final_count)
    
    def test_document_upload_notification(self):
        """Test: Notification created when document uploaded."""
        predossier = PreDossier.objects.create(
            user=self.user,
            demarche=self.demarche,
            title='Test PreDossier'
        )
        
        Notification.objects.filter(predossier=predossier).delete()
        initial_count = Notification.objects.count()
        
        # Create document
        doc = PreDossierDocument.objects.create(
            predossier=predossier,
            required_document=self.required_doc,
            title='Test Document',
            status='pending'
        )
        
        # Verify notification created
        self.assertEqual(Notification.objects.count(), initial_count + 1)
        notification = Notification.objects.latest('created_at')
        self.assertEqual(notification.notification_type, 'info')
        self.assertIn('ajouté', notification.title.lower())
    
    def test_document_verified_notification(self):
        """Test: Notification when document verified."""
        predossier = PreDossier.objects.create(
            user=self.user,
            demarche=self.demarche,
            title='Test PreDossier'
        )
        
        doc = PreDossierDocument.objects.create(
            predossier=predossier,
            required_document=self.required_doc,
            title='Test Document',
            status='uploaded'
        )
        
        Notification.objects.filter(predossier=predossier).delete()
        initial_count = Notification.objects.count()
        
        # Verify document
        doc.status = 'verified'
        doc.save(update_fields=['status'])
        
        # Check notification
        new_notifs = Notification.objects.filter(predossier=predossier)
        self.assertEqual(new_notifs.count(), 1)
        self.assertEqual(new_notifs.first().notification_type, 'success')
        self.assertIn('vérifié', new_notifs.first().title.lower())
    
    def test_document_rejected_notification(self):
        """Test: Notification when document rejected."""
        predossier = PreDossier.objects.create(
            user=self.user,
            demarche=self.demarche,
            title='Test PreDossier'
        )
        
        doc = PreDossierDocument.objects.create(
            predossier=predossier,
            required_document=self.required_doc,
            title='Test Document',
            status='uploaded'
        )
        
        Notification.objects.filter(predossier=predossier).delete()
        
        # Reject document
        doc.status = 'rejected'
        doc.save(update_fields=['status'])
        
        # Check notification
        new_notifs = Notification.objects.filter(predossier=predossier)
        self.assertEqual(new_notifs.count(), 1)
        self.assertEqual(new_notifs.first().notification_type, 'alert')
        self.assertIn('rejeté', new_notifs.first().title.lower())


class NotificationAPITests(TestCase):
    """Test Notification REST API endpoints."""
    
    def setUp(self):
        """Setup test client and fixtures."""
        self.client = APIClient()
        self.user = User.objects.create_user('testuser', 'test@test.com', 'testpass123')
        self.other_user = User.objects.create_user('other', 'other@test.com', 'testpass123')
        
        # Create notifications
        self.notif1 = Notification.objects.create(
            user=self.user,
            notification_type='info',
            title='Test Notification 1',
            message='This is a test notification',
            is_read=False
        )
        
        self.notif2 = Notification.objects.create(
            user=self.user,
            notification_type='update',
            title='Test Notification 2',
            message='This is another test notification',
            is_read=True
        )
        
        self.other_notif = Notification.objects.create(
            user=self.other_user,
            notification_type='info',
            title='Other User Notification',
            message='This belongs to another user',
            is_read=False
        )
    
    def test_list_notifications_unauthenticated(self):
        """Test: Unauthenticated users cannot access notifications."""
        response = self.client.get('/api/v1/notifications/')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
    
    def test_list_notifications_authenticated(self):
        """Test: Authenticated users see only their notifications."""
        self.client.force_authenticate(user=self.user)
        response = self.client.get('/api/v1/notifications/')
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 2)
        
        # Verify notifications belong to user
        notification_ids = [n['id'] for n in response.data]
        self.assertIn(str(self.notif1.id), notification_ids)
        self.assertIn(str(self.notif2.id), notification_ids)
        self.assertNotIn(str(self.other_notif.id), notification_ids)
    
    def test_mark_notification_read(self):
        """Test: Mark individual notification as read."""
        self.client.force_authenticate(user=self.user)
        
        self.assertFalse(self.notif1.is_read)
        self.assertIsNone(self.notif1.read_at)
        
        response = self.client.post(f'/api/v1/notifications/{self.notif1.id}/mark_read/')
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.notif1.refresh_from_db()
        self.assertTrue(self.notif1.is_read)
        self.assertIsNotNone(self.notif1.read_at)
    
    def test_mark_all_read(self):
        """Test: Mark all notifications as read."""
        self.client.force_authenticate(user=self.user)
        
        # Create unread notification
        notif3 = Notification.objects.create(
            user=self.user,
            notification_type='info',
            title='Unread',
            message='Not read yet',
            is_read=False
        )
        
        initial_unread = Notification.objects.filter(
            user=self.user,
            is_read=False
        ).count()
        self.assertEqual(initial_unread, 2)
        
        response = self.client.post('/api/v1/notifications/mark_all_read/')
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        unread_count = Notification.objects.filter(
            user=self.user,
            is_read=False
        ).count()
        self.assertEqual(unread_count, 0)
    
    def test_unread_count(self):
        """Test: Get unread notification count."""
        self.client.force_authenticate(user=self.user)
        
        response = self.client.get('/api/v1/notifications/unread_count/')
        
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['count'], 1)  # Only notif1 is unread


class NotificationDisplayTests(TestCase):
    """Test notification display and UI correctness."""
    
    def setUp(self):
        """Setup fixtures."""
        self.user = User.objects.create_user('testuser', 'test@test.com', 'testpass123')
    
    def test_notification_has_all_required_fields(self):
        """Test: Notification has all required fields for display."""
        notif = Notification.objects.create(
            user=self.user,
            notification_type='info',
            title='Test Title',
            message='Test message content',
            is_read=False
        )
        
        # Verify all fields present
        self.assertIsNotNone(notif.id)
        self.assertEqual(notif.notification_type, 'info')
        self.assertEqual(notif.title, 'Test Title')
        self.assertEqual(notif.message, 'Test message content')
        self.assertFalse(notif.is_read)
        self.assertIsNone(notif.read_at)
        self.assertIsNotNone(notif.created_at)
    
    def test_notification_type_choices(self):
        """Test: Can create notifications with all valid types."""
        valid_types = ['info', 'reminder', 'update', 'alert']
        
        for notif_type in valid_types:
            notif = Notification.objects.create(
                user=self.user,
                notification_type=notif_type,
                title=f'Test {notif_type}',
                message=f'Message for {notif_type}'
            )
            self.assertEqual(notif.notification_type, notif_type)
    
    def test_notification_ordering(self):
        """Test: Notifications ordered by creation date (newest first)."""
        notif1 = Notification.objects.create(
            user=self.user,
            notification_type='info',
            title='First',
            message='First notification'
        )
        
        notif2 = Notification.objects.create(
            user=self.user,
            notification_type='info',
            title='Second',
            message='Second notification'
        )
        
        notifs = Notification.objects.filter(user=self.user)
        self.assertEqual(notifs[0], notif2)  # Newest first
        self.assertEqual(notifs[1], notif1)


class NotificationEdgeCasesTests(TestCase):
    """Test edge cases and error handling."""
    
    def setUp(self):
        """Setup fixtures."""
        self.user = User.objects.create_user('testuser', 'test@test.com', 'testpass123')
        self.category = Category.objects.create(
            name='Category',
            slug='category',
            description='Test category'
        )
        self.demarche = Demarche.objects.create(
            title='Demarche',
            slug='demarche',
            description='Test demarche',
            category=self.category,
            status='published'
        )
    
    def test_notification_with_deleted_predossier(self):
        """Test: Notification handles deleted PreDossier gracefully."""
        predossier = PreDossier.objects.create(
            user=self.user,
            demarche=self.demarche,
            title='Test'
        )
        
        notif = Notification.objects.create(
            user=self.user,
            notification_type='info',
            title='Test',
            message='Test',
            predossier=predossier
        )
        
        # Delete predossier
        predossier.delete()
        
        # Notification should still exist (with null predossier)
        notif.refresh_from_db()
        self.assertIsNone(notif.predossier)
    
    def test_empty_notification_list(self):
        """Test: User with no notifications gets empty list."""
        new_user = User.objects.create_user('newuser', 'new@test.com', 'pass')
        notifs = Notification.objects.filter(user=new_user)
        self.assertEqual(notifs.count(), 0)
    
    def test_very_long_title_truncation(self):
        """Test: Very long titles don't break display."""
        long_title = 'A' * 300  # Exceeds CharField limit
        
        # Should fail at model level
        with self.assertRaises(ValueError):
            Notification.objects.create(
                user=self.user,
                notification_type='info',
                title=long_title,
                message='Test'
            )
    
    def test_special_characters_in_message(self):
        """Test: Special characters handled in messages."""
        special_chars = '!@#$%^&*()[]{}|\\<>?/.,;:\'"'
        
        notif = Notification.objects.create(
            user=self.user,
            notification_type='info',
            title='Special Chars',
            message=f'Message with {special_chars}'
        )
        
        notif.refresh_from_db()
        self.assertIn(special_chars, notif.message)


@pytest.mark.asyncio
class NotificationRealtimeTests(TestCase):
    """Test real-time notification behavior (would use WebSocket mocking)."""
    
    def setUp(self):
        self.user = User.objects.create_user('testuser', 'test@test.com', 'testpass123')
    
    def test_notification_timestamp_precision(self):
        """Test: Notification created_at timestamp is accurate."""
        before = timezone.now()
        
        notif = Notification.objects.create(
            user=self.user,
            notification_type='info',
            title='Test',
            message='Test'
        )
        
        after = timezone.now()
        
        # Timestamp should be within 1 second of now
        self.assertGreaterEqual(notif.created_at, before)
        self.assertLessEqual(notif.created_at, after)
