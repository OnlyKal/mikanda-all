from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(r'categories', views.BusinessCategoryViewSet, basename='business-category')
router.register(r'businesses', views.BusinessViewSet, basename='business')
router.register(r'posts', views.BusinessPostViewSet, basename='business-post')

urlpatterns = [
    path('', include(router.urls)),
]
