"""Settings URL routing for MIKANDA API."""

from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import (
    ProvinceViewSet, CityViewSet, MinistryViewSet,
    PartnerViewSet, ServiceBookingViewSet, ChatbotFAQViewSet,
    TestimonialViewSet, app_settings, search_chatbot,
)

router = DefaultRouter()
router.register(r'provinces', ProvinceViewSet, basename='province')
router.register(r'cities', CityViewSet, basename='city')
router.register(r'ministries', MinistryViewSet, basename='ministry')
router.register(r'partners', PartnerViewSet, basename='partner')
router.register(r'bookings', ServiceBookingViewSet, basename='booking')
router.register(r'chatbot', ChatbotFAQViewSet, basename='chatbot-faq')
router.register(r'testimonials', TestimonialViewSet, basename='testimonial')

urlpatterns = [
    path('', include(router.urls)),
    path('app/', app_settings, name='app-settings'),
    path('search-chatbot/', search_chatbot, name='search-chatbot'),
]
