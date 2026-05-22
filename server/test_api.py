"""API endpoint verification for MIKANDA."""
import json
import urllib.request
import urllib.error

BASE = 'http://127.0.0.1:8000'
pass_count = 0
fail_count = 0
warn_count = 0
token = None


def req(method, path, data=None, auth=False, expect=200):
    global pass_count, fail_count, token
    url = f'{BASE}{path}'
    headers = {'Content-Type': 'application/json'}
    if auth and token:
        headers['Authorization'] = f'Bearer {token}'
    body = json.dumps(data).encode() if data else None
    try:
        r = urllib.request.Request(url, data=body, headers=headers, method=method)
        resp = urllib.request.urlopen(r)
        code = resp.getcode()
        raw = resp.read().decode()
        result = json.loads(raw) if raw.strip() else {}
        ok = code == expect
        if ok:
            pass_count += 1
            print(f'  ✅ {method} {path} → {code}')
        else:
            fail_count += 1
            print(f'  ❌ {method} {path} → {code} (expected {expect})')
        return result, code
    except urllib.error.HTTPError as e:
        code = e.code
        try:
            body_resp = json.loads(e.read().decode())
        except Exception:
            body_resp = {}
        if code == expect:
            pass_count += 1
            print(f'  ✅ {method} {path} → {code} (expected)')
            return body_resp, code
        else:
            fail_count += 1
            print(f'  ❌ {method} {path} → {code} (expected {expect})')
            return body_resp, code
    except Exception as e:
        fail_count += 1
        print(f'  ❌ {method} {path} → ERROR: {e}')
        return None, 0


print('=' * 60)
print('VÉRIFICATION DU SERVEUR')
print('=' * 60)

# Health check
result, code = req('GET', '/api/v1/health/')
if result:
    print(f'     → status={result.get("status")}, app={result.get("app")}, version={result.get("version")}')

# Admin accessible
try:
    r = urllib.request.urlopen(f'{BASE}/admin/login/?next=/admin/')
    if r.getcode() == 200:
        pass_count += 1
        print(f'  ✅ GET /admin/ → 200 (page de connexion)')
except Exception as e:
    fail_count += 1
    print(f'  ❌ GET /admin/ → ERROR: {e}')

print()
print('=' * 60)
print('AUTHENTIFICATION JWT')
print('=' * 60)

# Login (token obtain)
result, code = req('POST', '/api/v1/users/token/', {
    'email': 'citoyen@mikanda.com',
    'password': 'Test2026!'
})
if result and 'access' in result:
    token = result['access']
    print(f'     → Token obtenu: {token[:30]}...')

# Token refresh
if result and 'refresh' in result:
    refresh = result['refresh']
    r2, c2 = req('POST', '/api/v1/users/token/refresh/', {'refresh': refresh})
    if r2 and 'access' in r2:
        print(f'     → Token rafraîchi OK')

# Wrong password → 401
req('POST', '/api/v1/users/token/', {'email': 'citoyen@mikanda.com', 'password': 'wrong'}, expect=401)

print()
print('=' * 60)
print('INSCRIPTION UTILISATEUR')
print('=' * 60)

# Register new user
result, code = req('POST', '/api/v1/users/register/', {
    'email': 'test_api@mikanda.com',
    'password': 'TestApi2026!',
    'password_confirm': 'TestApi2026!',
    'first_name': 'Test',
    'last_name': 'API',
    'phone': '+243999000002',
}, expect=201)
if code == 201:
    print(f'     → Utilisateur créé: {result.get("email")}')
elif code == 400:
    # Already exists from previous run
    pass_count += 1
    fail_count -= 1
    print(f'  ✅ POST /api/v1/users/register/ → 400 (utilisateur existe déjà, OK)')

# Register with missing password → 400
req('POST', '/api/v1/users/register/', {'email': 'bad@test.com'}, expect=400)

# Register with mismatched passwords → 400
req('POST', '/api/v1/users/register/', {
    'email': 'bad2@test.com',
    'password': 'TestApi2026!',
    'password_confirm': 'Different2026!',
}, expect=400)

print()
print('=' * 60)
print('PROFIL UTILISATEUR')
print('=' * 60)

# Profile (authenticated)
req('GET', '/api/v1/users/profile/', auth=True)

# Profile without auth → 401
req('GET', '/api/v1/users/profile/', auth=False, expect=401)

# Update profile
req('PATCH', '/api/v1/users/profile/', {'first_name': 'Jean-Pierre'}, auth=True)

# Change password
req('PUT', '/api/v1/users/change-password/', {
    'old_password': 'Test2026!',
    'new_password': 'NewTest2026!',
    'new_password_confirm': 'NewTest2026!',
}, auth=True)

# Re-login with new password
result, code = req('POST', '/api/v1/users/token/', {
    'email': 'citoyen@mikanda.com',
    'password': 'NewTest2026!'
})
if result and 'access' in result:
    token = result['access']

# Change password back
req('PUT', '/api/v1/users/change-password/', {
    'old_password': 'NewTest2026!',
    'new_password': 'Test2026!',
    'new_password_confirm': 'Test2026!',
}, auth=True)

print()
print('=' * 60)
print('API CATÉGORIES')
print('=' * 60)

result, code = req('GET', '/api/v1/categories/')
if result:
    cats = result.get('results', result) if isinstance(result, dict) else result
    if isinstance(cats, list):
        print(f'     → {len(cats)} catégories retournées')
        for c in cats[:3]:
            print(f'       - {c.get("name")} (slug: {c.get("slug")}, demarches: {c.get("demarchesCount", c.get("demarches_count", "?"))})')

# Category detail
req('GET', '/api/v1/categories/1/')

# Category demarches
req('GET', '/api/v1/categories/1/demarches/')

print()
print('=' * 60)
print('API DÉMARCHES')
print('=' * 60)

# List
result, code = req('GET', '/api/v1/demarches/')
demarche_id = None
if result:
    dems = result.get('results', result) if isinstance(result, dict) else result
    if isinstance(dems, list) and len(dems) > 0:
        demarche_id = dems[0].get('id')
        print(f'     → {len(dems)} démarche(s), première: {dems[0].get("title")}')

# Detail
if demarche_id:
    result, code = req('GET', f'/api/v1/demarches/{demarche_id}/')
    if result:
        keys = list(result.keys())
        print(f'     → Champs retournés: {len(keys)} ({", ".join(keys[:10])}...)')
        # Verify nested data
        steps = result.get('steps', [])
        documents = result.get('required_documents', result.get('requiredDocuments', []))
        faqs = result.get('faqs', [])
        locations = result.get('submission_locations', result.get('submissionLocations', []))
        mistakes = result.get('common_mistakes', result.get('commonMistakes', []))
        assistances = result.get('assistances', [])
        updates = result.get('updates', [])
        print(f'     → steps={len(steps)}, docs={len(documents)}, faqs={len(faqs)}, locs={len(locations)}, mistakes={len(mistakes)}, assist={len(assistances)}, updates={len(updates)}')

# Sub-endpoints
if demarche_id:
    req('GET', f'/api/v1/demarches/{demarche_id}/steps/')
    req('GET', f'/api/v1/demarches/{demarche_id}/documents/')
    req('GET', f'/api/v1/demarches/{demarche_id}/faqs/')
    req('GET', f'/api/v1/demarches/{demarche_id}/submission_locations/')
    req('GET', f'/api/v1/demarches/{demarche_id}/common_mistakes/')
    req('GET', f'/api/v1/demarches/{demarche_id}/assistances/')
    req('GET', f'/api/v1/demarches/{demarche_id}/updates/')

# Featured
req('GET', '/api/v1/demarches/featured/')

# Popular
req('GET', '/api/v1/demarches/popular/')

# Search
req('GET', '/api/v1/demarches/search/?search=passeport')

# Filter by difficulty
req('GET', '/api/v1/demarches/?difficulty=medium')

# Non-existent demarche → 404
req('GET', '/api/v1/demarches/99999/', expect=404)

print()
print('=' * 60)
print('API HISTORIQUE')
print('=' * 60)

# List history (auth required)
req('GET', '/api/v1/history/', auth=True)

# Recent history
req('GET', '/api/v1/history/recent/', auth=True)

# Create history entry
if demarche_id:
    # First delete existing to avoid unique constraint
    result, code = req('GET', '/api/v1/history/', auth=True)
    existing = result.get('results', result) if isinstance(result, dict) else result
    if isinstance(existing, list):
        for h in existing:
            if h.get('demarche') == demarche_id:
                req('DELETE', f'/api/v1/history/{h["id"]}/', auth=True, expect=204)

    req('POST', '/api/v1/history/', {'demarche': demarche_id}, auth=True, expect=201)

# History without auth → 401
req('GET', '/api/v1/history/', auth=False, expect=401)

print()
print('=' * 60)
print('ADMIN CRUD (admin-only endpoints)')
print('=' * 60)

# Login as admin
result, code = req('POST', '/api/v1/users/token/', {
    'email': 'admin@mikanda.com',
    'password': 'Admin2026!'
})
admin_token = None
if result and 'access' in result:
    admin_token = result['access']

# Create demarche as admin
old_token = token
if admin_token:
    token = admin_token
    result, code = req('POST', '/api/v1/demarches/', {
        'title': 'Test Demarche API',
        'slug': 'test-demarche-api',
        'description': 'Created via API test',
        'category': 1,
        'status': 'draft',
    }, auth=True, expect=201)
    new_id = result.get('id') if result else None

    if new_id:
        # Update
        req('PATCH', f'/api/v1/demarches/{new_id}/', {'title': 'Test Demarche API Updated'}, auth=True)
        # Delete
        req('DELETE', f'/api/v1/demarches/{new_id}/', auth=True, expect=204)

    # Citizen cannot create → 403
    token = old_token
    req('POST', '/api/v1/demarches/', {
        'title': 'Should Fail',
        'slug': 'should-fail',
        'description': 'Citizen cannot create',
        'category': 1,
    }, auth=True, expect=403)

token = old_token

print()
print('=' * 60)
print('GESTION DES ERREURS')
print('=' * 60)

# 404 on non-existent endpoint
req('GET', '/api/v1/nonexistent/', expect=404)

# 405 method not allowed
req('DELETE', '/api/v1/categories/1/', expect=405)

# Malformed JSON
try:
    r = urllib.request.Request(
        f'{BASE}/api/v1/users/register/',
        data=b'{bad json}',
        headers={'Content-Type': 'application/json'},
        method='POST'
    )
    resp = urllib.request.urlopen(r)
    fail_count += 1
    print(f'  ❌ Malformed JSON → should have failed')
except urllib.error.HTTPError as e:
    if e.code == 400:
        pass_count += 1
        print(f'  ✅ Malformed JSON → 400 Bad Request')
    else:
        fail_count += 1
        print(f'  ❌ Malformed JSON → {e.code}')

print()
print('=' * 60)
print('VÉRIFICATION LOCALISATION VIA API')
print('=' * 60)

if demarche_id:
    result, code = req('GET', f'/api/v1/demarches/{demarche_id}/submission_locations/')
    if result and isinstance(result, list) and len(result) > 0:
        loc = result[0]
        lat = loc.get('latitude')
        lon = loc.get('longitude')
        landmark = loc.get('landmark')
        print(f'     → lat={lat}, lon={lon}')
        print(f'     → landmark={landmark}')
        if lat and lon:
            pass_count += 1
            print(f'  ✅ Géolocalisation accessible via API')
        else:
            fail_count += 1
            print(f'  ❌ Géolocalisation manquante')

print()
print('=' * 60)
print('VÉRIFICATION MISES À JOUR VIA API')
print('=' * 60)

if demarche_id:
    result, code = req('GET', f'/api/v1/demarches/{demarche_id}/updates/')
    if result and isinstance(result, list):
        print(f'     → {len(result)} mise(s) à jour')
        if len(result) > 0:
            print(f'     → Dernière: {result[0].get("description", "?")} ({result[0].get("updatedAt", result[0].get("updated_at", "?"))})')

print()
print('=' * 60)
print('RÉSUMÉ FINAL')
print('=' * 60)
print(f'  ✅ PASS: {pass_count}')
print(f'  ❌ FAIL: {fail_count}')
print(f'  ⚠️  WARN: {warn_count}')
total = pass_count + fail_count
if fail_count == 0:
    print(f'\n  🎉 TOUS LES TESTS PASSENT ({total}/{total})')
else:
    print(f'\n  {pass_count}/{total} tests passent, {fail_count} échecs')
