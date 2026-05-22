from rest_framework import viewsets, status, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, IsAuthenticatedOrReadOnly, AllowAny
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from django_filters.rest_framework import DjangoFilterBackend
from django.db.models import Q, F
from django.db import transaction
from .models import BusinessCategory, Business, BusinessPost, PostMedia
from .serializers import (
    BusinessCategorySerializer,
    BusinessListSerializer,
    BusinessDetailSerializer,
    BusinessCreateSerializer,
    BusinessPostListSerializer,
    BusinessPostCreateSerializer,
    PostMediaSerializer
)


class BusinessCategoryViewSet(viewsets.ReadOnlyModelViewSet):
    """ViewSet pour les catégories/secteurs d'activité"""
    queryset = BusinessCategory.objects.filter(is_active=True)
    serializer_class = BusinessCategorySerializer
    permission_classes = [AllowAny]
    lookup_field = 'slug'


class BusinessViewSet(viewsets.ModelViewSet):
    """ViewSet pour les entreprises"""
    queryset = Business.objects.all()
    permission_classes = [IsAuthenticatedOrReadOnly]
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['category', 'status', 'city', 'is_featured']
    search_fields = ['name', 'description', 'short_description', 'city']
    ordering_fields = ['created_at', 'name', 'views_count']
    ordering = ['-is_featured', '-created_at']
    lookup_field = 'slug'

    def get_queryset(self):
        queryset = Business.objects.all()
        
        # Par défaut, montrer seulement les entreprises approuvées
        if not self.request.user.is_authenticated or not self.request.user.is_staff:
            queryset = queryset.filter(status='approved')
        
        # Filtre par catégorie (slug)
        category_slug = self.request.query_params.get('category_slug')
        if category_slug:
            queryset = queryset.filter(category__slug=category_slug)
        
        # Mes entreprises
        if self.request.query_params.get('my_businesses') == 'true':
            if self.request.user.is_authenticated:
                queryset = Business.objects.filter(owner=self.request.user)
            else:
                queryset = Business.objects.none()
        
        return queryset.select_related('category', 'owner')

    def get_serializer_class(self):
        if self.action == 'list':
            return BusinessListSerializer
        elif self.action in ['create', 'update', 'partial_update']:
            return BusinessCreateSerializer
        return BusinessDetailSerializer

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        # Atomic increment to avoid race condition
        Business.objects.filter(pk=instance.pk).update(views_count=F('views_count') + 1)
        instance.refresh_from_db()
        serializer = self.get_serializer(instance)
        return Response(serializer.data)

    @action(detail=False, methods=['get'], permission_classes=[IsAuthenticated])
    def my_businesses(self, request):
        """Retourne les entreprises de l'utilisateur connecté"""
        queryset = Business.objects.filter(owner=request.user)
        serializer = BusinessListSerializer(queryset, many=True, context={'request': request})
        return Response(serializer.data)

    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated])
    def create_post(self, request, slug=None):
        """Créer un post pour une entreprise"""
        business = self.get_object()
        
        # Vérifier que l'utilisateur est le propriétaire
        if business.owner != request.user:
            return Response(
                {'error': "Vous n'êtes pas propriétaire de cette entreprise."},
                status=status.HTTP_403_FORBIDDEN
            )
        
        serializer = BusinessPostCreateSerializer(data=request.data, context={'request': request})
        if serializer.is_valid():
            serializer.save(business=business)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class BusinessPostViewSet(viewsets.ModelViewSet):
    """ViewSet pour les publications"""
    queryset = BusinessPost.objects.filter(is_active=True)
    permission_classes = [IsAuthenticatedOrReadOnly]
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['business', 'is_active']
    search_fields = ['title', 'description']
    ordering_fields = ['created_at', 'views_count']
    ordering = ['-created_at']

    def get_queryset(self):
        queryset = BusinessPost.objects.filter(is_active=True)
        
        # Filtrer par entreprise (slug)
        business_slug = self.request.query_params.get('business_slug')
        if business_slug:
            queryset = queryset.filter(business__slug=business_slug)
        
        return queryset.select_related('business').prefetch_related('media_files')

    def get_serializer_class(self):
        if self.action in ['create', 'update', 'partial_update']:
            return BusinessPostCreateSerializer
        return BusinessPostListSerializer

    def perform_create(self, serializer):
        # Vérifier que l'utilisateur est propriétaire de l'entreprise
        business = serializer.validated_data.get('business')
        if business.owner != self.request.user:
            raise PermissionError("Vous n'êtes pas propriétaire de cette entreprise.")
        serializer.save()

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        # Atomic increment to avoid race condition
        BusinessPost.objects.filter(pk=instance.pk).update(views_count=F('views_count') + 1)
        instance.refresh_from_db()
        serializer = self.get_serializer(instance)
        return Response(serializer.data)

    @action(detail=True, methods=['post'], permission_classes=[AllowAny])
    def record_view(self, request, pk=None):
        """Incrémenter le compteur de vues d'un post (appelé au scroll)"""
        post = self.get_object()
        BusinessPost.objects.filter(pk=post.pk).update(views_count=F('views_count') + 1)
        post.refresh_from_db()
        return Response({'views_count': post.views_count})

    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated])
    def add_media(self, request, pk=None):
        """Ajouter un média à un post (max 3)"""
        post = self.get_object()
        
        # Vérifier que l'utilisateur est le propriétaire
        if post.business.owner != request.user:
            return Response(
                {'error': "Vous n'êtes pas propriétaire de cette entreprise."},
                status=status.HTTP_403_FORBIDDEN
            )
        
        file = request.FILES.get('file')
        if not file:
            return Response(
                {'error': "Aucun fichier fourni."},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # File size validation (50MB max)
        max_size = 50 * 1024 * 1024
        if file.size > max_size:
            return Response(
                {'error': "Fichier trop volumineux (max 50MB)."},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Atomic check + create to prevent race condition on media count
        with transaction.atomic():
            current_count = post.media_files.select_for_update().count()
            if current_count >= 3:
                return Response(
                    {'error': "Un post ne peut avoir que 3 fichiers maximum."},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            media = PostMedia.objects.create(
                post=post,
                file=file,
                caption=request.data.get('caption', ''),
                order=current_count
            )
        
        serializer = PostMediaSerializer(media, context={'request': request})
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['delete'], permission_classes=[IsAuthenticated])
    def remove_media(self, request, pk=None):
        """Supprimer un média d'un post"""
        post = self.get_object()
        
        # Vérifier que l'utilisateur est le propriétaire
        if post.business.owner != request.user:
            return Response(
                {'error': "Vous n'êtes pas propriétaire de cette entreprise."},
                status=status.HTTP_403_FORBIDDEN
            )
        
        media_id = request.data.get('media_id')
        if not media_id:
            return Response(
                {'error': "media_id requis."},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        try:
            media = post.media_files.get(id=media_id)
            media.delete()
            return Response(status=status.HTTP_204_NO_CONTENT)
        except PostMedia.DoesNotExist:
            return Response(
                {'error': "Média non trouvé."},
                status=status.HTTP_404_NOT_FOUND
            )

