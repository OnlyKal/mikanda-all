"""
URL configuration for MIKANDA — Administrative Orientation Platform
"""
from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response


@api_view(['GET'])
@permission_classes([AllowAny])
def health_check(request):
    return Response({'status': 'healthy', 'app': 'MIKANDA', 'version': '1.0.0'})


urlpatterns = [
    path('admin/', admin.site.urls),

    # API v1
    path('api/v1/users/', include('users.urls')),
    path('api/v1/', include('demarches.urls')),
    path('api/v1/documents/', include('documents.urls')),
    path('api/v1/predossiers/', include('predossiers.urls')),
    path('api/v1/notifications/', include('notifications.urls')),
    path('api/v1/settings/', include('settings.urls')),
    path('api/v1/directory/', include('directory.urls')),

    # Health
    path('api/v1/health/', health_check, name='health-check'),

    # DRF browsable API auth
    path('api-auth/', include('rest_framework.urls')),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
