"""Pre-dossiers URL routing for MIKANDA API."""

from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import (
    PreDossierViewSet, PreDossierDocumentViewSet, AppointmentViewSet,
    AccompanimentRequestViewSet, AccompanimentRequestAdminViewSet,
    FlexPayCallbackView
)

router = DefaultRouter()
router.register(r'predossiers', PreDossierViewSet, basename='predossier')
router.register(r'predossier-documents', PreDossierDocumentViewSet, basename='predossier-document')
router.register(r'appointments', AppointmentViewSet, basename='appointment')
router.register(r'accompaniment-requests', AccompanimentRequestViewSet, basename='accompaniment-request')
router.register(r'admin/accompaniment-requests', AccompanimentRequestAdminViewSet, basename='admin-accompaniment-request')

urlpatterns = [
    path('flexpay/callback/', FlexPayCallbackView.as_view(), name='flexpay-callback'),
    path('', include(router.urls)),
]
