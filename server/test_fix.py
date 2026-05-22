import os
import django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'server.settings')
django.setup()

from demarches.models import Demarche
from demarches.serializers import DemarcheDetailSerializer

demarche = Demarche.objects.filter(status='published').first()
if demarche:
    serializer = DemarcheDetailSerializer(demarche)
    data = serializer.data
    print("✓ Serialization successful!")
    fields = ['display_objective', 'display_use_case', 'display_title']
    for f in fields:
        print(f"  - {f}: {'✓' if f in data else '✗'}")
