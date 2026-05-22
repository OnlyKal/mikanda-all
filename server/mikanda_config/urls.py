"""
URL configuration for MIKANDA - Administrative Orientation Platform
"""
from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static

urlpatterns = [
    # ADMIN
    path('admin/', admin.site.urls),
    
    # API v1 ROUTES
    path('api/v1/users/', include('users.urls')),
    path('api/v1/', include('demarches.urls')),
    path('api/v1/documents/', include('documents.urls')),
    path('api/v1/predossiers/', include('predossiers.urls')),
    path('api/v1/notifications/', include('notifications.urls')),
    path('api/v1/settings/', include('settings.urls')),
    
    # DJANGO REST FRAMEWORK AUTH
    path('api-auth/', include('rest_framework.urls')),
]

# Static and Media files
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
    urlpatterns += static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)
