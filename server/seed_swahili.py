"""
Seed Swahili translations for all translatable models.
Run: python3 seed_swahili.py
"""
import django, os
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'server.settings')
django.setup()

from demarches.models import (
    Category, Demarche, Step, FAQ, CommonMistake,
    RequiredDocument, SubmissionLocation, Province, City,
)

# ═══ Categories ═══

CATEGORY_SW = {
    'Identité & état civil': 'Utambulisho & hali ya kiraia',
    'Résidence & vie quotidienne': 'Makazi & maisha ya kila siku',
    'Justice & documents légaux': 'Haki & nyaraka za kisheria',
    'Voyage & mobilité': 'Safari & usafiri',
    'Emploi & carrière': 'Ajira & kazi',
    'Entrepreneuriat': 'Ujasiriamali',
    'Banque & services financiers': 'Benki & huduma za kifedha',
}

for cat in Category.objects.all():
    sw = CATEGORY_SW.get(cat.name)
    if sw:
        cat.name_sw = sw
        cat.save(update_fields=['name_sw'])
        print(f"  ✓ Category: {cat.name} → {sw}")

# ═══ Provinces & Cities ═══

for p in Province.objects.all():
    if not p.name_sw:
        p.name_sw = p.name  # Kinshasa = Kinshasa
        p.save(update_fields=['name_sw'])
        print(f"  ✓ Province: {p.name} → {p.name_sw}")

for c in City.objects.all():
    if not c.name_sw:
        c.name_sw = c.name
        c.save(update_fields=['name_sw'])
        print(f"  ✓ City: {c.name} → {c.name_sw}")

# ═══ Demarches ═══

DEMARCHE_SW = {
    'Obtenir un passeport ordinaire': {
        'title': 'Kupata pasipoti ya kawaida',
        'description': 'Mwongozo kamili wa kupata pasipoti ya kawaida nchini DRC.',
        'objective': 'Mwongozo kamili wa kupata pasipoti ya kawaida nchini DRC.',
        'use_case': 'Mwongozo kamili wa kupata pasipoti ya kawaida nchini DRC.',
    },
    'Obtenir une attestation de résidence': {
        'title': 'Kupata cheti cha makazi',
        'description': 'Ombi la cheti cha makazi kutoka kwa mamlaka za mitaa.',
        'objective': 'Ombi la cheti cha makazi kutoka kwa mamlaka za mitaa.',
        'use_case': 'Ombi la cheti cha makazi kutoka kwa mamlaka za mitaa.',
    },
    'Obtenir un extrait du casier judiciaire': {
        'title': 'Kupata nakala ya kumbukumbu ya mahakama',
        'description': 'Utaratibu wa kupata nakala ya kumbukumbu yako ya mahakama.',
        'objective': 'Utaratibu wa kupata nakala ya kumbukumbu yako ya mahakama.',
        'use_case': 'Utaratibu wa kupata nakala ya kumbukumbu yako ya mahakama.',
    },
    'Obtenir un permis de conduire': {
        'title': 'Kupata leseni ya udereva',
        'description': 'Utaratibu kamili wa kupata leseni yako ya udereva.',
        'objective': 'Utaratibu kamili wa kupata leseni yako ya udereva.',
        'use_case': 'Utaratibu kamili wa kupata leseni yako ya udereva.',
    },
    'Demander un permis de travail': {
        'title': 'Kuomba kibali cha kazi',
        'description': 'Mwongozo wa kupata kibali cha kazi nchini DRC.',
        'objective': 'Mwongozo wa kupata kibali cha kazi nchini DRC.',
        'use_case': 'Mwongozo wa kupata kibali cha kazi nchini DRC.',
    },
    'Créer une entreprise': {
        'title': 'Kuanzisha biashara',
        'description': 'Utaratibu wa kuanzisha biashara halali ya kibiashara.',
        'objective': 'Utaratibu wa kuanzisha biashara halali ya kibiashara.',
        'use_case': 'Utaratibu wa kuanzisha biashara halali ya kibiashara.',
    },
    'Ouvrir un compte bancaire': {
        'title': 'Kufungua akaunti ya benki',
        'description': 'Mwongozo wa kufungua akaunti ya benki katika taasisi ya kifedha.',
        'objective': 'Mwongozo wa kufungua akaunti ya benki katika taasisi ya kifedha.',
        'use_case': 'Mwongozo wa kufungua akaunti ya benki katika taasisi ya kifedha.',
    },
}

for d in Demarche.objects.all():
    sw = DEMARCHE_SW.get(d.title)
    if sw:
        d.title_sw = sw['title']
        d.description_sw = sw['description']
        d.objective_sw = sw['objective']
        d.use_case_sw = sw['use_case']
        d.save(update_fields=['title_sw', 'description_sw', 'objective_sw', 'use_case_sw'])
        print(f"  ✓ Demarche: {d.title} → {sw['title']}")

# ═══ Steps (only demarche_id=1: passeport) ═══

STEP_SW = {
    'Retirer le formulaire': {
        'title': 'Kuchukua fomu',
        'description': 'Nenda DGM kuchukua fomu ya maombi.',
    },
    'Remplir le formulaire': {
        'title': 'Kujaza fomu',
        'description': 'Jaza fomu na taarifa zinazohitajika.',
    },
    'Rassembler les documents': {
        'title': 'Kukusanya nyaraka',
        'description': 'Kusanya nyaraka zote zinazohitajika (angalia orodha).',
    },
    'Déposer le dossier': {
        'title': 'Kuwasilisha jalada',
        'description': 'Wasilisha jalada kamili kwenye dirisha la DGM.',
    },
    'Payer les frais': {
        'title': 'Kulipa ada',
        'description': 'Fanya malipo ya ada za kibalozi.',
    },
    'Prise d\'empreintes et photo': {
        'title': 'Kupiga alama za vidole na picha',
        'description': 'Jiwasilishe kwa biometria.',
    },
    'Retirer le passeport': {
        'title': 'Kuchukua pasipoti',
        'description': 'Chukua pasipoti kwenye dirisha la utoaji.',
    },
}

for s in Step.objects.all():
    sw = STEP_SW.get(s.title)
    if sw:
        s.title_sw = sw['title']
        s.description_sw = sw['description']
        s.save(update_fields=['title_sw', 'description_sw'])
        print(f"  ✓ Step: {s.title} → {sw['title']}")

# ═══ FAQs ═══

FAQ_SW = {
    'Combien de temps prend l\'obtention d\'un passeport ?': {
        'question': 'Inachukua muda gani kupata pasipoti?',
        'answer': 'Kwa utaratibu wa kawaida, hesabu wiki 2 hadi 4. Kwa utaratibu wa haraka (USD 250), pasipoti inaweza kuwa tayari ndani ya siku 5 hadi 7.',
    },
    'Puis-je faire la demande en ligne ?': {
        'question': 'Je, ninaweza kuomba mtandaoni?',
        'answer': 'Hapana, maombi lazima yafanywe ana kwa ana katika DGM kwa ajili ya kuchukua alama za vidole na picha ya biometria.',
    },
    'Mon ancien passeport est expiré, que faire ?': {
        'question': 'Pasipoti yangu ya zamani imeisha muda, nifanye nini?',
        'answer': 'Unaweza kuomba upya. Leta pasipoti ya zamani iliyoisha muda wake pamoja na nyaraka zingine zinazohitajika.',
    },
}

for f in FAQ.objects.all():
    sw = FAQ_SW.get(f.question)
    if sw:
        f.question_sw = sw['question']
        f.answer_sw = sw['answer']
        f.save(update_fields=['question_sw', 'answer_sw'])
        print(f"  ✓ FAQ: {f.question[:50]} → {sw['question'][:50]}")

# ═══ Common Mistakes ═══

MISTAKE_SW = {
    'Photos non conformes': {
        'title': 'Picha zisizo sahihi',
        'description': 'Hakikisha picha zinakidhi viwango vya pasipoti (4x4, mandharinyuma nyeupe).',
    },
    'Documents non légalisés': {
        'title': 'Nyaraka zisizothibitishwa',
        'description': 'Nyaraka zote lazima zithibitishwe kwanza kabla ya kuwasilishwa.',
    },
}

for m in CommonMistake.objects.all():
    sw = MISTAKE_SW.get(m.title)
    if sw:
        m.title_sw = sw['title']
        m.description_sw = sw['description']
        m.save(update_fields=['title_sw', 'description_sw'])
        print(f"  ✓ Mistake: {m.title} → {sw['title']}")

# ═══ Required Documents ═══

REQDOC_SW = {
    'Formulaire de demande rempli': {
        'name': 'Fomu ya maombi iliyojazwa',
        'description': 'Fomu ya maombi iliyojazwa vizuri.',
    },
    'Acte de naissance ou jugement supplétif': {
        'name': 'Cheti cha kuzaliwa au hukumu ya ziada',
        'description': 'Hati rasmi ya kuzaliwa.',
    },
    'Attestation de nationalité congolaise': {
        'name': 'Cheti cha uraia wa Kongo',
        'description': 'Uthibitisho wa utaifa wa Kongo.',
    },
    'Carte d\'électeur ou ancien passeport': {
        'name': 'Kadi ya mpiga kura au pasipoti ya zamani',
        'description': 'Utambulisho wa ziada.',
    },
    'Photos d\'identité (format passeport)': {
        'name': 'Picha za kitambulisho (muundo wa pasipoti)',
        'description': 'Picha za pasipoti 4x4 mandharinyuma nyeupe.',
    },
    'Quittance de paiement': {
        'name': 'Risiti ya malipo',
        'description': 'Uthibitisho wa malipo ya ada.',
    },
    'Attestation de résidence': {
        'name': 'Cheti cha makazi',
        'description': 'Cheti cha makazi kutoka kwa mamlaka za mitaa.',
    },
}

for r in RequiredDocument.objects.all():
    sw = REQDOC_SW.get(r.name)
    if sw:
        r.name_sw = sw['name']
        r.description_sw = sw.get('description', '')
        r.save(update_fields=['name_sw', 'description_sw'])
        print(f"  ✓ ReqDoc: {r.name} → {sw['name']}")

# ═══ Submission Locations ═══

LOC_SW = {
    'Direction Générale de Migration - Siège': 'Kurugenzi Kuu ya Uhamiaji - Makao Makuu',
}

for loc in SubmissionLocation.objects.all():
    sw = LOC_SW.get(loc.name)
    if sw:
        loc.name_sw = sw
        loc.save(update_fields=['name_sw'])
        print(f"  ✓ Location: {loc.name} → {sw}")

# ═══ Also fill English where missing ═══

print("\n=== Filling missing English translations ===")

STEP_EN = {
    'Retirer le formulaire': {
        'title': 'Collect the form',
        'description': 'Go to DGM to collect the application form.',
    },
    'Remplir le formulaire': {
        'title': 'Fill out the form',
        'description': 'Complete the form with the required information.',
    },
    'Rassembler les documents': {
        'title': 'Gather the documents',
        'description': 'Collect all required documents (see list).',
    },
    'Déposer le dossier': {
        'title': 'Submit the file',
        'description': 'Submit the complete file at the DGM counter.',
    },
    'Payer les frais': {
        'title': 'Pay the fees',
        'description': 'Make the consular fee payment.',
    },
    'Prise d\'empreintes et photo': {
        'title': 'Fingerprints and photo',
        'description': 'Appear for biometric data collection.',
    },
    'Retirer le passeport': {
        'title': 'Collect the passport',
        'description': 'Pick up the passport at the collection counter.',
    },
}

for s in Step.objects.all():
    en = STEP_EN.get(s.title)
    if en and not s.title_en:
        s.title_en = en['title']
        s.description_en = en['description']
        s.save(update_fields=['title_en', 'description_en'])
        print(f"  ✓ Step EN: {s.title} → {en['title']}")

FAQ_EN = {
    'Combien de temps prend l\'obtention d\'un passeport ?': {
        'question': 'How long does it take to get a passport?',
        'answer': 'Standard procedure takes 2 to 4 weeks. Express procedure ($250 USD) can deliver in 5 to 7 days.',
    },
    'Puis-je faire la demande en ligne ?': {
        'question': 'Can I apply online?',
        'answer': 'No, the application must be made in person at the DGM for fingerprinting and biometric photo.',
    },
    'Mon ancien passeport est expiré, que faire ?': {
        'question': 'My old passport has expired, what should I do?',
        'answer': 'You can apply for a renewal. Bring the expired passport along with the other required documents.',
    },
}

for f in FAQ.objects.all():
    en = FAQ_EN.get(f.question)
    if en and not f.question_en:
        f.question_en = en['question']
        f.answer_en = en['answer']
        f.save(update_fields=['question_en', 'answer_en'])
        print(f"  ✓ FAQ EN: {f.question[:40]} → {en['question'][:40]}")

MISTAKE_EN = {
    'Photos non conformes': {
        'title': 'Non-compliant photos',
        'description': 'Ensure photos meet passport standards (4x4, white background).',
    },
    'Documents non légalisés': {
        'title': 'Unlegalized documents',
        'description': 'All documents must be legalized before submission.',
    },
}

for m in CommonMistake.objects.all():
    en = MISTAKE_EN.get(m.title)
    if en and not m.title_en:
        m.title_en = en['title']
        m.description_en = en['description']
        m.save(update_fields=['title_en', 'description_en'])
        print(f"  ✓ Mistake EN: {m.title} → {en['title']}")

REQDOC_EN = {
    'Formulaire de demande rempli': 'Completed application form',
    'Acte de naissance ou jugement supplétif': 'Birth certificate or supplementary judgment',
    'Attestation de nationalité congolaise': 'Congolese nationality certificate',
    'Carte d\'électeur ou ancien passeport': 'Voter card or old passport',
    'Photos d\'identité (format passeport)': 'ID photos (passport format)',
    'Quittance de paiement': 'Payment receipt',
    'Attestation de résidence': 'Residence certificate',
}

for r in RequiredDocument.objects.all():
    en = REQDOC_EN.get(r.name)
    if en and not r.name_en:
        r.name_en = en
        r.save(update_fields=['name_en'])
        print(f"  ✓ ReqDoc EN: {r.name} → {en}")

LOC_EN = {
    'Direction Générale de Migration - Siège': 'General Directorate of Migration - Headquarters',
}

for loc in SubmissionLocation.objects.all():
    en = LOC_EN.get(loc.name)
    if en and not loc.name_en:
        loc.name_en = en
        loc.save(update_fields=['name_en'])
        print(f"  ✓ Location EN: {loc.name} → {en}")

print("\n✅ All Swahili (and missing English) translations seeded successfully!")
