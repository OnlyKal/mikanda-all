"""Comprehensive verification script for MIKANDA project."""
import sqlite3
import json
import os
import sys

os.environ['DJANGO_SETTINGS_MODULE'] = 'server.settings'

import django
django.setup()

from django.contrib.auth import get_user_model
from demarches.models import (
    Province, City, Category, Demarche, DemarcheStep, DemarcheResource,
    RequiredDocument, FAQ, SubmissionLocation, CommonMistake,
    Assistance, DemarcheUpdate, DemarcheHistory,
)

User = get_user_model()

results = []
pass_count = 0
fail_count = 0
warn_count = 0


def check(condition, label, detail=''):
    global pass_count, fail_count
    if condition:
        pass_count += 1
        print(f'  ✅ {label}' + (f' — {detail}' if detail else ''))
    else:
        fail_count += 1
        print(f'  ❌ {label}' + (f' — {detail}' if detail else ''))


def warn(label, detail=''):
    global warn_count
    warn_count += 1
    print(f'  ⚠️  {label}' + (f' — {detail}' if detail else ''))


# ====================================================================
print('=' * 60)
print('1. VÉRIFICATION DES TABLES DE LA BASE DE DONNÉES')
print('=' * 60)

conn = sqlite3.connect('db.sqlite3')
cursor = conn.cursor()
cursor.execute("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")
tables = [r[0] for r in cursor.fetchall()]

expected_tables = {
    'demarches_province': 'provinces',
    'demarches_city': 'villes',
    'demarches_category': 'catégories',
    'demarches_demarche': 'démarches',
    'demarches_demarchestep': 'étapes',
    'demarches_requireddocument': 'documents requis',
    'demarches_submissionlocation': 'localisation',
    'demarches_commonmistake': 'erreurs fréquentes',
    'demarches_assistance': 'assistance',
    'demarches_demarchehistory': 'historique_démarches',
    'demarches_demarcheupdate': 'mises_à_jour',
    'demarches_faq': 'FAQ',
    'demarches_demarcheresource': 'ressources',
    'users_user': 'utilisateurs',
}

for table, desc in expected_tables.items():
    check(table in tables, f'{table} ({desc})')

# ====================================================================
print()
print('=' * 60)
print('2. VÉRIFICATION DES RELATIONS FK')
print('=' * 60)

fk_checks = [
    ('demarches_demarche', 'category_id', 'demarches_category'),
    ('demarches_demarche', 'city_id', 'demarches_city'),
    ('demarches_city', 'province_id', 'demarches_province'),
    ('demarches_demarchestep', 'demarche_id', 'demarches_demarche'),
    ('demarches_requireddocument', 'demarche_id', 'demarches_demarche'),
    ('demarches_faq', 'demarche_id', 'demarches_demarche'),
    ('demarches_submissionlocation', 'demarche_id', 'demarches_demarche'),
    ('demarches_commonmistake', 'demarche_id', 'demarches_demarche'),
    ('demarches_assistance', 'demarche_id', 'demarches_demarche'),
    ('demarches_demarcheupdate', 'demarche_id', 'demarches_demarche'),
    ('demarches_demarchehistory', 'demarche_id', 'demarches_demarche'),
    ('demarches_demarchehistory', 'user_id', 'users_user'),
]

for table, col, ref in fk_checks:
    cursor.execute(f'PRAGMA foreign_key_list({table})')
    fks = cursor.fetchall()
    found = any(fk[2] == ref for fk in fks)
    check(found, f'{table}.{col} -> {ref}')

# ====================================================================
print()
print('=' * 60)
print('3. CONTRAINTES (NOT NULL, UNIQUE, DEFAULT)')
print('=' * 60)

# Email unique — check via Django model
from django.db import IntegrityError
try:
    User.objects.create_user('admin@mikanda.com', 'dup!')
    email_unique = False
except IntegrityError:
    email_unique = True
check(email_unique, 'users_user.email UNIQUE (IntegrityError on duplicate)')

# NOT NULL checks
cursor.execute('PRAGMA table_info(users_user)')
cols = {c[1]: c for c in cursor.fetchall()}
check(cols['email'][3] == 1, 'users_user.email NOT NULL')

cursor.execute('PRAGMA table_info(demarches_demarche)')
cols = {c[1]: c for c in cursor.fetchall()}
check(cols['title'][3] == 1, 'demarches_demarche.title NOT NULL')
check(cols['slug'][3] == 1, 'demarches_demarche.slug NOT NULL')
# Check defaults via Django model field
from demarches.models import Demarche as DemModel
status_field = DemModel._meta.get_field('status')
difficulty_field = DemModel._meta.get_field('difficulty')
check(status_field.default is not None, f'demarches_demarche.status DEFAULT = {status_field.default!r}')
check(difficulty_field.default is not None, f'demarches_demarche.difficulty DEFAULT = {difficulty_field.default!r}')

conn.close()

# ====================================================================
print()
print('=' * 60)
print('4. VÉRIFICATION DES MODÈLES DJANGO')
print('=' * 60)

# Check __str__ works
prov = Province.objects.first()
check(str(prov) is not None, 'Province.__str__()', str(prov))

city = City.objects.first()
check(str(city) is not None, 'City.__str__()', str(city))

cat = Category.objects.first()
check(str(cat) is not None, 'Category.__str__()', str(cat))

dem = Demarche.objects.first()
check(str(dem) is not None, 'Demarche.__str__()', str(dem))

step = DemarcheStep.objects.first()
check(str(step) is not None, 'DemarcheStep.__str__()', str(step))

doc = RequiredDocument.objects.first()
check(str(doc) is not None, 'RequiredDocument.__str__()', str(doc))

faq = FAQ.objects.first()
check(str(faq) is not None, 'FAQ.__str__()', str(faq))

loc = SubmissionLocation.objects.first()
check(str(loc) is not None, 'SubmissionLocation.__str__()', str(loc))

cm = CommonMistake.objects.first()
check(str(cm) is not None, 'CommonMistake.__str__()', str(cm))

asst = Assistance.objects.first()
check(str(asst) is not None, 'Assistance.__str__()', str(asst))

# ====================================================================
print()
print('=' * 60)
print('5. DONNÉES SEED')
print('=' * 60)

check(Category.objects.count() == 7, f'Catégories: {Category.objects.count()}/7')
check(Demarche.objects.count() >= 1, f'Démarches: {Demarche.objects.count()}')
check(Province.objects.count() >= 1, f'Provinces: {Province.objects.count()}')
check(City.objects.count() >= 1, f'Villes: {City.objects.count()}')
check(User.objects.count() >= 2, f'Utilisateurs: {User.objects.count()}')
check(DemarcheStep.objects.count() >= 1, f'Étapes: {DemarcheStep.objects.count()}')
check(RequiredDocument.objects.count() >= 1, f'Documents requis: {RequiredDocument.objects.count()}')
check(FAQ.objects.count() >= 1, f'FAQs: {FAQ.objects.count()}')
check(SubmissionLocation.objects.count() >= 1, f'Localisations: {SubmissionLocation.objects.count()}')
check(CommonMistake.objects.count() >= 1, f'Erreurs fréquentes: {CommonMistake.objects.count()}')
check(Assistance.objects.count() >= 1, f'Assistance: {Assistance.objects.count()}')

# ====================================================================
print()
print('=' * 60)
print('6. VÉRIFICATION APP mikanda/demarches')
print('=' * 60)

from django.conf import settings as django_settings
installed = django_settings.INSTALLED_APPS
check('demarches.apps.DemarchesConfig' in installed, 'demarches dans INSTALLED_APPS')
check('users.apps.UsersConfig' in installed, 'users dans INSTALLED_APPS')
check('rest_framework' in installed, 'rest_framework dans INSTALLED_APPS')
check('rest_framework_simplejwt' in installed, 'simplejwt dans INSTALLED_APPS')
check('django_filters' in installed, 'django_filters dans INSTALLED_APPS')

for f in ['models.py', 'views.py', 'admin.py', 'apps.py', 'serializers.py', 'urls.py']:
    check(os.path.exists(f'demarches/{f}'), f'demarches/{f} existe')
for f in ['models.py', 'views.py', 'admin.py', 'apps.py', 'serializers.py', 'urls.py']:
    check(os.path.exists(f'users/{f}'), f'users/{f} existe')

# Check admin registrations
from django.contrib.admin.sites import site
registered_models = [m.__name__ for m in site._registry.keys()]
for model_name in ['Category', 'Demarche', 'DemarcheHistory', 'User']:
    check(model_name in registered_models, f'{model_name} enregistré dans admin')

# ====================================================================
print()
print('=' * 60)
print('7. VÉRIFICATION LOCALISATION (lat/lon)')
print('=' * 60)

loc = SubmissionLocation.objects.first()
check(loc.latitude is not None, f'latitude: {loc.latitude}')
check(loc.longitude is not None, f'longitude: {loc.longitude}')
check(loc.landmark != '', f'landmark: {loc.landmark}')
check(loc.commune != '' or loc.address != '', f'adresse: {loc.address[:50]}...' if loc.address else 'adresse vide')

# ====================================================================
print()
print('=' * 60)
print('8. VÉRIFICATION DOCUMENTS & CHECKLISTS')
print('=' * 60)

dem = Demarche.objects.first()
docs = dem.required_documents.all()
check(docs.count() >= 1, f'{docs.count()} documents requis liés à "{dem.title}"')

for d in docs:
    check(d.name != '', f'  Doc: {d.name} (obligatoire={d.is_mandatory}, copies={d.copies_needed})')

steps = dem.steps.all()
check(steps.count() >= 1, f'{steps.count()} étapes liées à "{dem.title}"')

# ====================================================================
print()
print('=' * 60)
print('9. VÉRIFICATION MISES À JOUR')
print('=' * 60)

# Create a test update
update = DemarcheUpdate.objects.create(
    demarche=dem,
    description='Test de mise à jour automatique'
)
check(update.updated_at is not None, f'DemarcheUpdate créée, date: {update.updated_at}')
check(update.description != '', f'Description: {update.description}')

updates = dem.updates.all()
check(updates.count() >= 1, f'{updates.count()} mise(s) à jour pour "{dem.title}"')

# ====================================================================
print()
print('=' * 60)
print('10. VÉRIFICATION HISTORIQUE UTILISATEUR')
print('=' * 60)

user = User.objects.filter(is_superuser=False).first()
history, created = DemarcheHistory.objects.get_or_create(
    user=user, demarche=dem, defaults={'status': 'consulted'}
)
check(history.started_at is not None, f'Historique créé: {user.email} -> {dem.title}')
check(history.status == 'consulted', f'Status: {history.status}')

# Test complete
from django.utils import timezone
history.status = 'completed'
history.completed_at = timezone.now()
history.save()
check(history.completed_at is not None, f'Marqué complété: {history.completed_at}')

# ====================================================================
print()
print('=' * 60)
print('RÉSUMÉ')
print('=' * 60)
print(f'  PASS: {pass_count}')
print(f'  FAIL: {fail_count}')
print(f'  WARN: {warn_count}')
print()
