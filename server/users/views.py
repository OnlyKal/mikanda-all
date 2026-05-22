"""User views for MIKANDA API."""

from django.contrib.auth import get_user_model
from rest_framework import generics, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import APIToken
from .serializers import (
    APITokenSerializer, ChangePasswordSerializer, UserRegistrationSerializer,
    UserSerializer, UserUpdateSerializer,
)

User = get_user_model()


class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    permission_classes = [AllowAny]
    serializer_class = UserRegistrationSerializer


class UserProfileView(generics.RetrieveUpdateAPIView):
    permission_classes = [IsAuthenticated]

    def get_serializer_class(self):
        if self.request.method in ['PUT', 'PATCH']:
            return UserUpdateSerializer
        return UserSerializer

    def get_object(self):
        return self.request.user


class ChangePasswordView(generics.UpdateAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = ChangePasswordSerializer

    def get_object(self):
        return self.request.user

    def update(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user = self.get_object()
        if not user.check_password(serializer.validated_data['old_password']):
            return Response(
                {'old_password': 'Mot de passe incorrect.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        user.set_password(serializer.validated_data['new_password'])
        user.save()
        return Response({'message': 'Mot de passe modifié avec succès.'})


class APITokenView(APIView):
    """Manage user API token for developers."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        """Get current API token if exists."""
        try:
            token = request.user.api_token
            serializer = APITokenSerializer(token)
            return Response(serializer.data)
        except APIToken.DoesNotExist:
            return Response({'key': None}, status=status.HTTP_200_OK)

    def post(self, request):
        """Create or regenerate API token."""
        action = request.data.get('action')

        try:
            token = request.user.api_token
            if action == 'regenerate':
                token.regenerate()
            serializer = APITokenSerializer(token)
            return Response(serializer.data)
        except APIToken.DoesNotExist:
            token = APIToken.objects.create(user=request.user)
            serializer = APITokenSerializer(token)
            return Response(serializer.data, status=status.HTTP_201_CREATED)

    def delete(self, request):
        """Revoke API token."""
        try:
            request.user.api_token.delete()
            return Response({'message': 'Token révoqué avec succès.'}, status=status.HTTP_204_NO_CONTENT)
        except APIToken.DoesNotExist:
            return Response({'error': 'Aucun token à révoquer.'}, status=status.HTTP_404_NOT_FOUND)
