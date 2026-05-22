#!/usr/bin/env python
"""Test PDF search engine directly."""

import os
import sys
import django

sys.path.insert(0, '/Users/cgiibnn/Desktop/JUSTIN/PROJECTS/mikanda/server')
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'server.settings')
django.setup()

from settings.pdf_search import get_pdf_search_engine

# Get engine
engine = get_pdf_search_engine()

print("="*60)
print("PDF SEARCH ENGINE TEST")
print("="*60)

print(f"\n✓ Engine initialized: {engine.initialized}")
print(f"✓ Documents loaded: {len(engine.documents)}")
print(f"✓ FAISS index: {engine.index is not None}")

if engine.documents:
    print(f"\n📄 First 3 documents:")
    for i, doc in enumerate(engine.documents[:3]):
        print(f"  {i+1}. {doc['source']} (p.{doc['page']}): {doc['text'][:100]}...")

print(f"\n🔍 Testing search query: 'RDC'")
results = engine.search('RDC', top_k=5)
print(f"  Results found: {len(results)}")

for i, result in enumerate(results):
    print(f"  {i+1}. [{result['source']} p.{result['page']}] (similarity: {result['similarity']:.3f})")
    print(f"     {result['text'][:150]}...")

print("\n" + "="*60)
