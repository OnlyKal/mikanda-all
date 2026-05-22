"""Seed the database with 7 categories and a sample demarche."""

from django.core.management.base import BaseCommand
from django.utils.text import slugify

from demarches.models import (
    Assistance, Category, CommonMistake, Demarche, DemarcheStep,
    FAQ, Province, City, RequiredDocument, SubmissionLocation,
)

CATEGORIES = [
    {
        'name': 'Identité & état civil',
        'name_ln': 'Bokotani & mikanda ya mbotama',
        'name_en': 'Identity & civil status',
        'description': 'Actes de naissance, cartes d\'identité, passeports, certificats de nationalité',
        'icon': 'fa-id-card',
    },
    {
        'name': 'Résidence & vie quotidienne',
        'name_ln': 'Bofandi & bomoi ya mokolo na mokolo',
        'name_en': 'Residence & daily life',
        'description': 'Attestations de résidence, permis de construire, raccordements eau et électricité',
        'icon': 'fa-home',
    },
    {
        'name': 'Justice & documents légaux',
        'name_ln': 'Bosembo & mikanda ya mibeko',
        'name_en': 'Justice & legal documents',
        'description': 'Casier judiciaire, légalisations, procurations, notariats',
        'icon': 'fa-gavel',
    },
    {
        'name': 'Voyage & mobilité',
        'name_ln': 'Mobembo & botamboli',
        'name_en': 'Travel & mobility',
        'description': 'Passeports, visas, permis de conduire, laissez-passer',
        'icon': 'fa-plane',
    },
    {
        'name': 'Emploi & carrière',
        'name_ln': 'Mosala & bolongani',
        'name_en': 'Employment & career',
        'description': 'Permis de travail, INSS, déclarations sociales, contrats',
        'icon': 'fa-briefcase',
    },
    {
        'name': 'Entrepreneuriat',
        'name_ln': 'Bosali ya mombongo',
        'name_en': 'Entrepreneurship',
        'description': 'Création d\'entreprise, RCCM, NIF, licences commerciales',
        'icon': 'fa-store',
    },
    {
        'name': 'Banque & services financiers',
        'name_ln': 'Banki & misala ya mosolo',
        'name_en': 'Banking & financial services',
        'description': 'Ouverture de compte, mobile money, transferts internationaux',
        'icon': 'fa-university',
    },
]


class Command(BaseCommand):
    help = 'Seed the database with 7 categories and a sample demarche'

    def handle(self, *args, **options):
        self.stdout.write('Seeding categories...')

        for i, cat_data in enumerate(CATEGORIES, start=1):
            cat, created = Category.objects.update_or_create(
                slug=slugify(cat_data['name']),
                defaults={**cat_data, 'order': i},
            )
            action = 'Created' if created else 'Updated'
            self.stdout.write(f'  {action}: {cat.name}')

        # Seed a Province + City
        kinshasa_prov, _ = Province.objects.get_or_create(
            code='KN',
            defaults={
                'name': 'Kinshasa',
                'name_ln': 'Kinshasa',
                'name_en': 'Kinshasa',
                'capital': 'Kinshasa',
            }
        )
        kinshasa_city, _ = City.objects.get_or_create(
            province=kinshasa_prov,
            name='Kinshasa',
            defaults={'name_ln': 'Kinshasa', 'name_en': 'Kinshasa'}
        )

        # Seed demarches for each category
        self.stdout.write('Seeding demarches...')
        
        demarches_data = [
            {
                'slug': 'passeport-ordinaire',
                'category_slug': 'identite-etat-civil',
                'title': 'Obtenir un passeport ordinaire',
                'title_ln': 'Kozwa passeport ya kawaida',
                'title_en': 'Obtain an ordinary passport',
                'description': 'Guide complet pour obtenir un passeport ordinaire en RDC.',
                'is_featured': True,
            },
            {
                'slug': 'attestation-residence',
                'category_slug': 'residence-vie-quotidienne',
                'title': 'Obtenir une attestation de résidence',
                'title_ln': 'Kozwa lettre ya bofandi',
                'title_en': 'Obtain a residence certificate',
                'description': 'Demande d\'attestation de résidence auprès des autorités locales.',
                'is_featured': False,
            },
            {
                'slug': 'extrait-casier-judiciaire',
                'category_slug': 'justice-documents-legaux',
                'title': 'Obtenir un extrait du casier judiciaire',
                'title_ln': 'Kozwa lettre ya makamá',
                'title_en': 'Obtain judicial record extract',
                'description': 'Procédure pour obtenir votre extrait du casier judiciaire.',
                'is_featured': False,
            },
            {
                'slug': 'permis-conduire',
                'category_slug': 'voyage-mobilite',
                'title': 'Obtenir un permis de conduire',
                'title_ln': 'Kozwa licence ya kolonga',
                'title_en': 'Obtain driving license',
                'description': 'Démarche complète pour obtenir votre permis de conduire.',
                'is_featured': False,
            },
            {
                'slug': 'permit-travail',
                'category_slug': 'emploi-carriere',
                'title': 'Demander un permis de travail',
                'title_ln': 'Kimba licence ya mosala',
                'title_en': 'Request work permit',
                'description': 'Guide pour l\'obtention d\'un permis de travail en RDC.',
                'is_featured': False,
            },
            {
                'slug': 'creation-entreprise',
                'category_slug': 'entrepreneuriat',
                'title': 'Créer une entreprise',
                'title_ln': 'Kolongisa mosala mwa yo',
                'title_en': 'Create a business',
                'description': 'Procédure de création d\'une entreprise commerciale légale.',
                'is_featured': False,
            },
            {
                'slug': 'ouverture-compte-bancaire',
                'category_slug': 'banque-services-financiers',
                'title': 'Ouvrir un compte bancaire',
                'title_ln': 'Funguka konto ya banki',
                'title_en': 'Open a bank account',
                'description': 'Guide pour ouvrir un compte bancaire dans une institution financière.',
                'is_featured': False,
            },
        ]
        
        for demarche_info in demarches_data:
            category = Category.objects.get(slug=demarche_info['category_slug'])
            
            demarche, created = Demarche.objects.update_or_create(
                slug=demarche_info['slug'],
                defaults={
                    'title': demarche_info['title'],
                    'title_ln': demarche_info['title_ln'],
                    'title_en': demarche_info['title_en'],
                    'description': demarche_info['description'],
                    'objective': demarche_info['description'],
                    'use_case': demarche_info['description'],
                    'category': category,
                    'city': kinshasa_city,
                    'status': 'published',
                    'difficulty': 'easy',
                    'estimated_time': '1-3 semaines',
                    'cost': 'Gratuit',
                    'administration': 'Administration locale',
                    'schedule': 'Lundi - Vendredi, 8h00 - 16h00',
                    'reliability_status': 'verified',
                    'is_featured': demarche_info['is_featured'],
                }
            )
            
            if created:
                self.stdout.write(f'  Created demarche: {demarche.title}')
            else:
                self.stdout.write(f'  Updated demarche: {demarche.title}')

        self.stdout.write(self.style.SUCCESS('Database seeded successfully!'))
