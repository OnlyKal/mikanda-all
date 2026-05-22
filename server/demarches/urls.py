"""Demarches URL routing for MIKANDA API."""

from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import (
    CategoryViewSet, DemarcheHistoryViewSet, DemarcheViewSet,
    SubmissionLocationViewSet,
)

router = DefaultRouter()
router.register(r'categories', CategoryViewSet, basename='category')
router.register(r'demarches', DemarcheViewSet, basename='demarche')
router.register(r'history', DemarcheHistoryViewSet, basename='demarche-history')
router.register(r'locations', SubmissionLocationViewSet, basename='submission-location')

urlpatterns = [
    path('', include(router.urls)),
]
