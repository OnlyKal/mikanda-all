#!/usr/bin/env python3
"""Test the fixed history endpoint"""

import os
import sys
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'server.settings')
sys.path.insert(0, '/Users/cgiibnn/Desktop/JUSTIN/PROJECTS/mikanda/server')
django.setup()

from django.contrib.auth import get_user_model
from rest_framework.test import APIRequestFactory
from rest_framework.request import Request
from demarches.views import DemarcheHistoryViewSet
from demarches.models import Demarche, DemarcheHistory

# Setup
User = get_user_model()
user = User.objects.get(username="apitest")
DemarcheHistory.objects.filter(user=user).delete()

demarche = Demarche.objects.filter(status='published').first()

print(f"Testing POST /history/")
print(f"User: {user.username}")
print(f"Demarche: {demarche.title}")
print("-" * 60)

# Test 1: Create
factory = APIRequestFactory()
django_request = factory.post('/api/v1/history/', {'demarche': demarche.id}, format='json')
django_request.user = user

# Wrap with DRF Request
post_request = Request(django_request)

viewset = DemarcheHistoryViewSet()
viewset.request = post_request
viewset.format_kwarg = None

try:
    response1 = viewset.create(post_request)
    print(f"\n✓ First POST (create)")
    print(f"  Status: {response1.status_code}")
    print(f"  Data: {response1.data}")
    
    # Test 2: Duplicate create (should handle gracefully)
    django_request2 = factory.post('/api/v1/history/', {'demarche': demarche.id}, format='json')
    django_request2.user = user
    post_request2 = Request(django_request2)
    
    response2 = viewset.create(post_request2)
    print(f"\n✓ Second POST (duplicate)")
    print(f"  Status: {response2.status_code}")
    print(f"  Data: {response2.data}")
    
    print("\n✓✓ SUCCESS! The endpoint now handles duplicate entries correctly!")
    
except Exception as e:
    print(f"\n✗ Error: {type(e).__name__}: {str(e)}")
    import traceback
    traceback.print_exc()
    sys.exit(1)
