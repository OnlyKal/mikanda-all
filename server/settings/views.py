"""
Settings views for MIKANDA API
"""

from rest_framework import viewsets, status
from rest_framework.decorators import action, api_view, permission_classes as perm
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.filters import SearchFilter
from django_filters.rest_framework import DjangoFilterBackend
from django.db.models import Q

from .models import Ministry, Partner, ServiceBooking, ChatbotFAQ, AppSettings, Testimonial
from demarches.models import Province, City
from .serializers import (
    ProvinceSerializer, ProvinceListSerializer, CitySerializer,
    MinistrySerializer, PartnerSerializer,
    ServiceBookingSerializer, ServiceBookingCreateSerializer,
    ChatbotFAQSerializer, AppSettingsSerializer, TestimonialSerializer,
)
from .pdf_search import search_pdfs


class ProvinceViewSet(viewsets.ReadOnlyModelViewSet):
    """Provinces API"""
    
    queryset = Province.objects.filter(is_active=True)
    permission_classes = [AllowAny]
    
    def get_serializer_class(self):
        if self.action == 'retrieve':
            return ProvinceSerializer
        return ProvinceListSerializer
    
    @action(detail=True, methods=['get'])
    def cities(self, request, pk=None):
        """Get cities in a province"""
        province = self.get_object()
        cities = province.cities.filter(is_active=True)
        serializer = CitySerializer(cities, many=True, context={'request': request})
        return Response(serializer.data)


class CityViewSet(viewsets.ReadOnlyModelViewSet):
    """Cities API"""
    
    queryset = City.objects.filter(is_active=True)
    serializer_class = CitySerializer
    permission_classes = [AllowAny]
    filterset_fields = ['province']


class MinistryViewSet(viewsets.ReadOnlyModelViewSet):
    """Ministries API"""
    
    queryset = Ministry.objects.filter(is_active=True)
    serializer_class = MinistrySerializer
    permission_classes = [AllowAny]


class PartnerViewSet(viewsets.ReadOnlyModelViewSet):
    """Partners / Advertisers API"""

    queryset = Partner.objects.filter(is_active=True)
    serializer_class = PartnerSerializer
    permission_classes = [AllowAny]
    filter_backends = [DjangoFilterBackend, SearchFilter]
    filterset_fields = ['category', 'city', 'is_featured', 'is_verified']
    search_fields = ['name', 'address', 'city', 'commune', 'services']

    @action(detail=False, methods=['get'])
    def featured(self, request):
        """Get featured partners for advertising display."""
        qs = self.get_queryset().filter(is_featured=True)[:6]
        serializer = self.get_serializer(qs, many=True)
        return Response(serializer.data)

    @action(detail=False, methods=['get'])
    def categories(self, request):
        """Get available partner categories with counts."""
        from django.db.models import Count
        cats = (
            Partner.objects.filter(is_active=True)
            .values('category')
            .annotate(count=Count('id'))
            .order_by('category')
        )
        return Response([
            {'value': c['category'], 'label': dict(Partner.CATEGORY_CHOICES).get(c['category'], c['category']), 'count': c['count']}
            for c in cats
        ])


class ServiceBookingViewSet(viewsets.ModelViewSet):
    """Service bookings API (authenticated users)."""

    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ['status', 'partner']

    def get_queryset(self):
        return ServiceBooking.objects.filter(user=self.request.user).select_related('partner', 'demarche')

    def get_serializer_class(self):
        if self.action in ('create',):
            return ServiceBookingCreateSerializer
        return ServiceBookingSerializer

    @action(detail=True, methods=['post'])
    def cancel(self, request, pk=None):
        """Cancel a booking."""
        booking = self.get_object()
        if booking.status in ('completed', 'cancelled'):
            return Response(
                {'detail': 'Impossible d\'annuler cette réservation.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        booking.status = 'cancelled'
        booking.save(update_fields=['status', 'updated_at'])
        return Response(ServiceBookingSerializer(booking).data)


class ChatbotFAQViewSet(viewsets.ReadOnlyModelViewSet):
    """Chatbot FAQ entries for guided assistance."""

    queryset = ChatbotFAQ.objects.filter(is_active=True).select_related('related_demarche')
    serializer_class = ChatbotFAQSerializer
    permission_classes = [AllowAny]
    filter_backends = [DjangoFilterBackend, SearchFilter]
    filterset_fields = ['topic']
    search_fields = ['question', 'answer', 'keywords']

    @action(detail=False, methods=['get'])
    def topics(self, request):
        """Get available topics with counts."""
        from django.db.models import Count
        topics = (
            ChatbotFAQ.objects.filter(is_active=True)
            .values('topic')
            .annotate(count=Count('id'))
            .order_by('topic')
        )
        return Response([
            {'value': t['topic'], 'label': dict(ChatbotFAQ.TOPIC_CHOICES).get(t['topic'], t['topic']), 'count': t['count']}
            for t in topics
        ])

    @action(detail=False, methods=['get'])
    def search_answer(self, request):
        """Search for the best matching FAQ by query string."""
        query = request.query_params.get('q', '').strip().lower()
        if not query:
            return Response([])

        qs = self.get_queryset()
        # Search in question, answer, and keywords
        from django.db.models import Q
        results = qs.filter(
            Q(question__icontains=query)
            | Q(answer__icontains=query)
            | Q(keywords__icontains=query)
        )[:5]
        serializer = self.get_serializer(results, many=True)
        return Response(serializer.data)


class TestimonialViewSet(viewsets.ModelViewSet):
    """Testimonials API - public read, admin write."""

    queryset = Testimonial.objects.all()
    serializer_class = TestimonialSerializer
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ['is_active']

    def get_permissions(self):
        if self.action in ('list', 'retrieve'):
            return [AllowAny()]
        return [IsAuthenticated()]

    def get_queryset(self):
        # Public users see only active testimonials
        if self.action in ('list', 'retrieve') and not self.request.user.is_staff:
            return Testimonial.objects.filter(is_active=True)
        return Testimonial.objects.all()


@api_view(['GET'])
@perm([AllowAny])
def app_settings(request):
    """Get application settings"""
    settings = AppSettings.get_settings()
    serializer = AppSettingsSerializer(settings, context={'request': request})
    return Response(serializer.data)


@api_view(['GET'])
@perm([AllowAny])
def health_check(request):
    """Health check endpoint"""
    return Response({
        'status': 'healthy',
        'app': 'MIKANDA',
        'version': '1.0.0'
    })


@api_view(['GET'])
@perm([AllowAny])
def search_chatbot(request):
    """
    Search chatbot data combining FAQ entries and PDF documents.
    
    Query Parameters:
        q: Search query string
    
    Returns:
        Combined results from FAQs and PDFs with relevance scoring
    """
    query = request.query_params.get('q', '').strip()
    if not query:
        return Response([])
    
    results = {
        'faq': [],
        'pdf': [],
        'combined': []
    }
    
    # Search FAQs
    faq_qs = ChatbotFAQ.objects.filter(is_active=True).select_related('related_demarche')
    faq_results = faq_qs.filter(
        Q(question__icontains=query)
        | Q(answer__icontains=query)
        | Q(keywords__icontains=query)
    )[:5]
    
    results['faq'] = ChatbotFAQSerializer(faq_results, many=True, context={'request': request}).data
    
    # Search PDFs
    pdf_results = search_pdfs(query, top_k=5)
    results['pdf'] = pdf_results
    
    # Combine results prioritizing FAQs then PDFs
    combined = []
    combined.extend([{'type': 'faq', 'data': faq} for faq in results['faq']])
    combined.extend([{'type': 'pdf', 'data': pdf} for pdf in results['pdf']])
    
    results['combined'] = combined
    
    return Response(results)
