import django, os
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'server.settings')
django.setup()

from demarches.models import Demarche, Category

print("=== CATEGORIES ===")
for c in Category.objects.all()[:5]:
    print(f"  FR: {c.name}")
    print(f"  SW: {c.name_sw}")
    print(f"  EN: {c.name_en}")
    print(f"  LN: {c.name_ln}")
    print()

print("=== DEMARCHES ===")
for d in Demarche.objects.all()[:5]:
    print(f"  FR: {d.title}")
    print(f"  SW: {d.title_sw}")
    print(f"  EN: {d.title_en}")
    print(f"  LN: {d.title_ln}")
    print()
