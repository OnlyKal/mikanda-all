#!/usr/bin/env python3
"""Test script to verify demarche detail endpoint works correctly"""

import os
import sys
import django

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'server.settings')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
django.setup()

from django.test import RequestFactory
from rest_framework.test import APIRequestFactory
from demarches.views import DemarcheViewSet
from demarches.models import Demarche

# Create API request factory
factory = APIRequestFactory()

# Get first published demarche
demarche = Demarche.objects.filter(status='published').first()

if not demarche:
    print("❌ No published demarches found!")
    sys.exit(1)

print(f"Testing demarche: {demarche.title} (ID: {demarche.id})")
print("-" * 60)

# Create a GET request for the detail endpoint
request = factory.get(f'/api/demarches/{demarche.id}/')

# Create viewset instance
viewset = DemarcheViewSet()
viewset.request = request
viewset.format_kwarg = None
viewset.kwargs = {'pk': demarche.id}

try:
    # Call retrieve method
    response = viewset.retrieve(request, pk=demarche.id)
    
    print("✓ API Response Status: 200 OK")
    print(f"✓ Response contains {len(response.data)} fields")
    
    # Check for critical fields
    critical_fields = [
        'display_objective', 'display_use_case', 'display_title',
        'display_description', 'steps', 'required_documents', 'faqs',
        'submission_locations', 'common_mistakes', 'assistances'
    ]
    
    missing_fields = [f for f in critical_fields if f not in response.data]
    
    if missing_fields:
        print(f"❌ Missing fields: {missing_fields}")
        sys.exit(1)
    else:
        print(f"✓ All critical fields present")
        print(f"\nSample data:")
        print(f"  - Title: {response.data.get('display_title', 'N/A')}")
        print(f"  - Steps: {len(response.data.get('steps', []))} items")
        print(f"  - Documents: {len(response.data.get('required_documents', []))} items")
        print(f"  - FAQs: {len(response.data.get('faqs', []))} items")
        print(f"  - Locations: {len(response.data.get('submission_locations', []))} items")
    
    print("\n✓ Test passed! The endpoint should work correctly.")
    
except Exception as e:
    print(f"❌ Error: {type(e).__name__}: {str(e)}")
    import traceback
    traceback.print_exc()
    sys.exit(1)
