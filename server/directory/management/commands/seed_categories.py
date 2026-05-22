from django.core.management.base import BaseCommand
from directory.models import BusinessCategory


class Command(BaseCommand):
    help = 'Seed business categories'

    def handle(self, *args, **options):
        categories = [
            {'name': 'Commerce & Distribution', 'slug': 'commerce', 'icon': 'FiShoppingBag', 'description': 'Magasins, boutiques, supermarchés'},
            {'name': 'Services professionnels', 'slug': 'services', 'icon': 'FiBriefcase', 'description': 'Conseil, comptabilité, juridique'},
            {'name': 'Technologie & IT', 'slug': 'technologie', 'icon': 'FiMonitor', 'description': 'Informatique, logiciels, télécommunications'},
            {'name': 'Santé & Bien-être', 'slug': 'sante', 'icon': 'FiHeart', 'description': 'Cliniques, pharmacies, centres de santé'},
            {'name': 'Restauration & Hôtellerie', 'slug': 'restauration', 'icon': 'FiCoffee', 'description': 'Restaurants, hôtels, cafés'},
            {'name': 'Construction & BTP', 'slug': 'construction', 'icon': 'FiHome', 'description': 'Bâtiment, travaux publics, architecture'},
            {'name': 'Transport & Logistique', 'slug': 'transport', 'icon': 'FiTruck', 'description': 'Transport de personnes et marchandises'},
            {'name': 'Éducation & Formation', 'slug': 'education', 'icon': 'FiBook', 'description': 'Écoles, centres de formation, coaching'},
        ]

        for i, cat in enumerate(categories):
            obj, created = BusinessCategory.objects.get_or_create(
                slug=cat['slug'],
                defaults={**cat, 'order': i+1}
            )
            if created:
                self.stdout.write(self.style.SUCCESS(f"Créé: {cat['name']}"))
            else:
                self.stdout.write(f"Existe déjà: {cat['name']}")

        self.stdout.write(self.style.SUCCESS('Seed terminé!'))
