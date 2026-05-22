"""User URL routing for MIKANDA API."""

from django.urls import path
from django.views.decorators.csrf import csrf_exempt
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from .views import APITokenView, ChangePasswordView, RegisterView, UserProfileView

urlpatterns = [
    # JWT authentication (CSRF exempt for API usage)
    path('token/', csrf_exempt(TokenObtainPairView.as_view()), name='token_obtain_pair'),
    path('token/refresh/', csrf_exempt(TokenRefreshView.as_view()), name='token_refresh'),
    # Registration & profile
    path('register/', csrf_exempt(RegisterView.as_view()), name='register'),
    path('profile/', UserProfileView.as_view(), name='user-profile'),
    path('change-password/', ChangePasswordView.as_view(), name='change-password'),
    # API token management
    path('api-token/', APITokenView.as_view(), name='api-token'),
]
