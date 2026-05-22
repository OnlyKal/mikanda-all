"""Documents URL routing for MIKANDA API."""

from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import (
    DocumentTemplateViewSet, GeneratedDocumentViewSet,
    ChecklistViewSet, ChecklistItemViewSet,
)

router = DefaultRouter()
router.register(r'templates', DocumentTemplateViewSet, basename='document-template')
router.register(r'generated', GeneratedDocumentViewSet, basename='generated-document')
router.register(r'checklists', ChecklistViewSet, basename='checklist')
router.register(r'checklist-items', ChecklistItemViewSet, basename='checklist-item')

urlpatterns = [
    path('', include(router.urls)),
]
