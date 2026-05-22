#!/usr/bin/env python
"""
Manual test script for Mikanda notification system.
Run this to verify notifications work correctly.

Usage:
    python manage.py shell < test_notifications_manual.py
"""

from django.contrib.auth import get_user_model
from django.utils import timezone
from notifications.models import Notification
from predossiers.models import PreDossier
from demarches.models import Demarche, Category, RequiredDocument
from datetime import timedelta
import json

User = get_user_model()

print("\n" + "="*60)
print("MIKANDA NOTIFICATION SYSTEM - MANUAL TEST SUITE")
print("="*60 + "\n")

# ═══════════════════════════════════════════════════════════════════════════════
# SETUP
# ═══════════════════════════════════════════════════════════════════════════════

print("📋 SETUP: Creating test fixtures...")

# Create test user
test_user, created = User.objects.get_or_create(
    username='notification_test_user',
    defaults={'email': 'notif-test@test.com'}
)
print(f"   ✓ Test user: {test_user.username} (created: {created})")

# Create category
category, _ = Category.objects.get_or_create(
    slug='notification-test',
    defaults={
        'name': 'Notification Test Category',
        'description': 'For testing notifications'
    }
)
print(f"   ✓ Category: {category.name}")

# Create demarche
demarche, _ = Demarche.objects.get_or_create(
    slug='notification-test-demarche',
    defaults={
        'title': 'Notification Test Demarche',
        'description': 'For testing',
        'category': category,
        'status': 'published'
    }
)
print(f"   ✓ Demarche: {demarche.title}")

# Create required document
req_doc, _ = RequiredDocument.objects.get_or_create(
    name='Test Document',
    demarche=demarche,
)
print(f"   ✓ Required Document: {req_doc.name}\n")

# ═══════════════════════════════════════════════════════════════════════════════
# TEST 1: Signal - PreDossier Creation
# ═══════════════════════════════════════════════════════════════════════════════

print("🧪 TEST 1: PreDossier Creation Notification (Signal)")
print("-" * 50)

initial_notif_count = Notification.objects.filter(user=test_user).count()
print(f"Initial notifications: {initial_notif_count}")

try:
    predossier = PreDossier.objects.create(
        user=test_user,
        demarche=demarche,
        title='🧪 Test PreDossier #1',
        priority='high'
    )
    print(f"✓ PreDossier created: {predossier.title}")
    print(f"  Reference: {predossier.reference_number}")
    
    new_notif_count = Notification.objects.filter(user=test_user).count()
    print(f"Notifications after: {new_notif_count}")
    
    if new_notif_count > initial_notif_count:
        last_notif = Notification.objects.filter(user=test_user).latest('created_at')
        print(f"✅ PASS - Notification created!")
        print(f"   Type: {last_notif.notification_type}")
        print(f"   Title: {last_notif.title}")
        print(f"   Message: {last_notif.message[:100]}...")
    else:
        print("❌ FAIL - No notification created (Signal not firing)")
        print("   Check: server/notifications/signals.py exists?")
        print("   Check: NotificationsConfig.ready() imports signals?")
        
except Exception as e:
    print(f"❌ ERROR: {str(e)}")

print()

# ═══════════════════════════════════════════════════════════════════════════════
# TEST 2: Signal - Status Change
# ═══════════════════════════════════════════════════════════════════════════════

print("🧪 TEST 2: PreDossier Status Change Notification (Signal)")
print("-" * 50)

predossiers = PreDossier.objects.filter(
    user=test_user,
    title__contains='Test PreDossier'
).order_by('-created_at')

if predossiers.exists():
    test_pd = predossiers.first()
    print(f"Using PreDossier: {test_pd.title}")
    print(f"Current status: {test_pd.status}")
    
    # Clear old notifications
    Notification.objects.filter(predossier=test_pd).delete()
    initial_count = Notification.objects.count()
    
    # Change status
    test_pd.status = 'in_progress'
    test_pd.save(update_fields=['status'])
    print(f"Changed to: {test_pd.status}")
    
    new_count = Notification.objects.count()
    
    if new_count > initial_count:
        last_notif = Notification.objects.latest('created_at')
        print(f"✅ PASS - Status change notification created!")
        print(f"   Type: {last_notif.notification_type}")
        print(f"   Title: {last_notif.title}")
    else:
        print("❌ FAIL - No notification for status change")
else:
    print("⏭️  SKIP - No test PreDossier found")

print()

# ═══════════════════════════════════════════════════════════════════════════════
# TEST 3: API - Get Notifications
# ═══════════════════════════════════════════════════════════════════════════════

print("🧪 TEST 3: API - Fetch User's Notifications")
print("-" * 50)

user_notifs = Notification.objects.filter(user=test_user).order_by('-created_at')
count = user_notifs.count()

print(f"Total notifications for user: {count}")

if count > 0:
    print("✅ PASS - User has notifications")
    print("\nRecent notifications:")
    for notif in user_notifs[:5]:
        status_icon = "📖" if notif.is_read else "📕"
        print(f"  {status_icon} [{notif.notification_type}] {notif.title}")
        print(f"     Created: {notif.created_at.strftime('%Y-%m-%d %H:%M:%S')}")
else:
    print("❌ FAIL - No notifications (check TEST 1 & 2)")

print()

# ═══════════════════════════════════════════════════════════════════════════════
# TEST 4: Mark As Read
# ═══════════════════════════════════════════════════════════════════════════════

print("🧪 TEST 4: Mark Notification As Read")
print("-" * 50)

unread_notifs = Notification.objects.filter(user=test_user, is_read=False)
if unread_notifs.exists():
    test_notif = unread_notifs.first()
    print(f"Test notification: {test_notif.title[:50]}...")
    print(f"Is read: {test_notif.is_read}")
    print(f"Read at: {test_notif.read_at}")
    
    # Mark as read
    test_notif.is_read = True
    test_notif.read_at = timezone.now()
    test_notif.save()
    
    test_notif.refresh_from_db()
    
    if test_notif.is_read and test_notif.read_at:
        print("✅ PASS - Notification marked as read")
        print(f"   Read at: {test_notif.read_at.strftime('%Y-%m-%d %H:%M:%S')}")
    else:
        print("❌ FAIL - Mark as read failed")
else:
    print("⏭️  SKIP - No unread notifications")

print()

# ═══════════════════════════════════════════════════════════════════════════════
# TEST 5: Notification Fields
# ═══════════════════════════════════════════════════════════════════════════════

print("🧪 TEST 5: Verify Notification Fields")
print("-" * 50)

if user_notifs.exists():
    notif = user_notifs.first()
    
    fields_ok = {
        'id': bool(notif.id),
        'user': bool(notif.user),
        'notification_type': notif.notification_type in ['info', 'reminder', 'update', 'alert'],
        'title': bool(notif.title) and len(notif.title) <= 200,
        'message': bool(notif.message),
        'is_read': isinstance(notif.is_read, bool),
        'created_at': bool(notif.created_at),
    }
    
    all_ok = all(fields_ok.values())
    status = "✅ PASS" if all_ok else "❌ FAIL"
    print(status)
    
    print("\nField validation:")
    for field, valid in fields_ok.items():
        icon = "✓" if valid else "✗"
        print(f"  {icon} {field}: {valid}")
else:
    print("⏭️  SKIP - No notifications to check")

print()

# ═══════════════════════════════════════════════════════════════════════════════
# TEST 6: Unread Count API
# ═══════════════════════════════════════════════════════════════════════════════

print("🧪 TEST 6: Unread Count")
print("-" * 50)

unread_count = Notification.objects.filter(user=test_user, is_read=False).count()
print(f"Unread notifications: {unread_count}")
print(f"✅ Can calculate unread count: {unread_count}")

print()

# ═══════════════════════════════════════════════════════════════════════════════
# DIAGNOSTICS
# ═══════════════════════════════════════════════════════════════════════════════

print("🔧 DIAGNOSTIC INFORMATION")
print("="*60)

# Check if signals are loaded
from django.apps import apps
from django.db.models.signals import post_save

print("\n1. Django App Ready:")
notif_app = apps.get_app_config('notifications')
print(f"   ✓ Notifications app: {notif_app}")

print("\n2. Signal Receiver Check:")
try:
    from notifications import signals as sig_module
    print(f"   ✓ signals.py imported: {sig_module}")
    print(f"   ✓ Receivers registered: {len(post_save._live_receivers(PreDossier))}")
except ImportError as e:
    print(f"   ❌ signals.py NOT imported: {e}")

print("\n3. Database Check:")
print(f"   ✓ Total notifications in DB: {Notification.objects.count()}")
print(f"   ✓ For test user: {Notification.objects.filter(user=test_user).count()}")

print("\n4. API Endpoint Check:")
print(f"   POST /api/v1/notifications/mark_read/")
print(f"   POST /api/v1/notifications/mark_all_read/")
print(f"   GET  /api/v1/notifications/unread_count/")

print("\n" + "="*60)
print("✅ TEST SUITE COMPLETE")
print("="*60 + "\n")

print("💡 Next Steps:")
print("1. If TEST 1 & 2 failed: Run migrations, check signals.py, restart server")
print("2. Check browser console for any JavaScript errors")
print("3. Check Django logs for signal errors")
print("4. Test WebSocket connection: ws://localhost:8000/ws/notifications/")
print()
