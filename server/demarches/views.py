"""
Demarches views for MIKANDA API
"""

from django.utils import timezone
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import filters, viewsets, status
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAdminUser, IsAuthenticated
from rest_framework.response import Response

from .models import Category, Demarche, DemarcheHistory, SubmissionLocation
from .serializers import (
    AssistanceSerializer, CategorySerializer, CommonMistakeSerializer,
    DemarcheDetailSerializer, DemarcheHistorySerializer,
    DemarcheListSerializer, DemarcheUpdateSerializer, DemarcheWriteSerializer,
    FAQSerializer, GlobalSubmissionLocationSerializer,
    RequiredDocumentSerializer, StepSerializer,
    SubmissionLocationSerializer,
)


class CategoryViewSet(viewsets.ReadOnlyModelViewSet):
    """Categories API"""

    queryset = Category.objects.filter(is_active=True)
    serializer_class = CategorySerializer
    permission_classes = [AllowAny]

    @action(detail=True, methods=['get'])
    def demarches(self, request, pk=None):
        """Get all demarches in a category"""
        category = self.get_object()
        demarches = category.demarches.filter(status='published')
        serializer = DemarcheListSerializer(
            demarches, many=True, context={'request': request}
        )
        return Response(serializer.data)


class DemarcheViewSet(viewsets.ModelViewSet):
    """Demarches API — read for all, write for admin only"""

    permission_classes = [AllowAny]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['category', 'difficulty', 'is_featured', 'reliability_status', 'city']
    search_fields = [
        'title', 'title_ln', 'title_en',
        'description', 'description_ln', 'description_en',
        'objective', 'administration',
    ]
    ordering_fields = ['created_at', 'views_count', 'cost']
    ordering = ['-is_featured', '-views_count']

    def get_queryset(self):
        qs = Demarche.objects.select_related('category', 'city')
        if self.action in ('list', 'retrieve', 'featured', 'popular',
                           'steps', 'documents', 'faqs',
                           'submission_locations', 'common_mistakes',
                           'assistances', 'updates', 'search'):
            return qs.filter(status='published')
        return qs

    def get_permissions(self):
        if self.action in ('create', 'update', 'partial_update', 'destroy'):
            return [IsAdminUser()]
        return [AllowAny()]

    def get_serializer_class(self):
        if self.action in ('create', 'update', 'partial_update'):
            return DemarcheWriteSerializer
        if self.action == 'retrieve':
            return DemarcheDetailSerializer
        return DemarcheListSerializer

    def perform_create(self, serializer):
        instance = serializer.save()
        if instance.status == 'published' and not instance.published_at:
            instance.published_at = timezone.now()
            instance.save(update_fields=['published_at'])

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        instance.increment_views()
        serializer = self.get_serializer(instance)
        return Response(serializer.data)

    # ---- List sub-resources ----

    @action(detail=False, methods=['get'])
    def featured(self, request):
        """Get featured demarches"""
        demarches = self.get_queryset().filter(is_featured=True)[:10]
        serializer = DemarcheListSerializer(
            demarches, many=True, context={'request': request}
        )
        return Response(serializer.data)

    @action(detail=False, methods=['get'])
    def popular(self, request):
        """Get most popular demarches"""
        demarches = self.get_queryset().order_by('-views_count')[:10]
        serializer = DemarcheListSerializer(
            demarches, many=True, context={'request': request}
        )
        return Response(serializer.data)

    @action(detail=False, methods=['get'])
    def search(self, request):
        """Smart search across demarches (auto-applied filters + search)"""
        qs = self.filter_queryset(self.get_queryset())
        page = self.paginate_queryset(qs)
        if page is not None:
            serializer = DemarcheListSerializer(
                page, many=True, context={'request': request}
            )
            return self.get_paginated_response(serializer.data)
        serializer = DemarcheListSerializer(
            qs, many=True, context={'request': request}
        )
        return Response(serializer.data)

    @action(detail=True, methods=['get'])
    def steps(self, request, pk=None):
        """Get steps for a demarche"""
        demarche = self.get_object()
        serializer = StepSerializer(
            demarche.steps.all(), many=True, context={'request': request}
        )
        return Response(serializer.data)

    @action(detail=True, methods=['get'])
    def documents(self, request, pk=None):
        """Get required documents for a demarche"""
        demarche = self.get_object()
        serializer = RequiredDocumentSerializer(
            demarche.required_documents.all(), many=True, context={'request': request}
        )
        return Response(serializer.data)

    @action(detail=True, methods=['get'])
    def faqs(self, request, pk=None):
        """Get FAQs for a demarche"""
        demarche = self.get_object()
        serializer = FAQSerializer(
            demarche.faqs.filter(is_active=True), many=True, context={'request': request}
        )
        return Response(serializer.data)

    @action(detail=True, methods=['get'])
    def submission_locations(self, request, pk=None):
        """Get submission locations for a demarche"""
        demarche = self.get_object()
        serializer = SubmissionLocationSerializer(
            demarche.submission_locations.all(), many=True, context={'request': request}
        )
        return Response(serializer.data)

    @action(detail=True, methods=['get'])
    def common_mistakes(self, request, pk=None):
        """Get common mistakes for a demarche"""
        demarche = self.get_object()
        serializer = CommonMistakeSerializer(
            demarche.common_mistakes.all(), many=True, context={'request': request}
        )
        return Response(serializer.data)

    @action(detail=True, methods=['get'])
    def assistances(self, request, pk=None):
        """Get assistance contacts for a demarche"""
        demarche = self.get_object()
        serializer = AssistanceSerializer(
            demarche.assistances.all(), many=True, context={'request': request}
        )
        return Response(serializer.data)

    @action(detail=True, methods=['get'])
    def updates(self, request, pk=None):
        """Get update history for a demarche"""
        demarche = self.get_object()
        serializer = DemarcheUpdateSerializer(
            demarche.updates.all(), many=True, context={'request': request}
        )
        return Response(serializer.data)


class DemarcheHistoryViewSet(viewsets.ModelViewSet):
    """User demarche history — track consulted/started demarches"""

    serializer_class = DemarcheHistorySerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ['status']
    ordering = ['-started_at']

    def get_queryset(self):
        return DemarcheHistory.objects.filter(
            user=self.request.user
        ).select_related('demarche', 'demarche__category')

    def create(self, request, *args, **kwargs):
        """Override create to use get_or_create and handle duplicates gracefully"""
        # Get demarche_id from request data
        demarche_id = request.data.get('demarche')
        if not demarche_id:
            return super().create(request, *args, **kwargs)
        
        try:
            # Use get_or_create to handle duplicate entries gracefully
            history, created = DemarcheHistory.objects.get_or_create(
                user=request.user,
                demarche_id=demarche_id,
                defaults={'status': request.data.get('status', 'consulted')}
            )
            
            # If entry already exists, update the status if provided
            if not created and 'status' in request.data:
                history.status = request.data['status']
                history.save(update_fields=['status'])
            
            # Serialize and return the created/updated object
            serializer = self.get_serializer(history)
            headers = self.get_success_headers(serializer.data)
            return Response(
                serializer.data, 
                status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
                headers=headers
            )
        except Exception as e:
            # If anything goes wrong, fall back to parent implementation
            return super().create(request, *args, **kwargs)

    def perform_create(self, serializer):
        """This won't be called since we override create"""
        serializer.save(user=self.request.user)

    @action(detail=False, methods=['get'])
    def recent(self, request):
        """Get recently consulted demarches"""
        history = self.get_queryset()[:10]
        serializer = DemarcheHistorySerializer(history, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['post'])
    def complete(self, request, pk=None):
        """Mark a demarche as completed"""
        entry = self.get_object()
        entry.status = 'completed'
        entry.completed_at = timezone.now()
        entry.save(update_fields=['status', 'completed_at'])
        return Response(DemarcheHistorySerializer(entry).data)


class SubmissionLocationViewSet(viewsets.ReadOnlyModelViewSet):
    """Global listing of all submission locations (bureaux administratifs)."""

    serializer_class = GlobalSubmissionLocationSerializer
    permission_classes = [AllowAny]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_fields = ['city', 'commune']
    search_fields = ['name', 'address', 'commune', 'city', 'landmark']

    def get_queryset(self):
        return SubmissionLocation.objects.select_related(
            'demarche'
        ).order_by('city', 'name')
