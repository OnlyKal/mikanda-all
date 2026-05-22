"""
Documents views for MIKANDA API
"""

from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from django.http import HttpResponse
from django.template.loader import render_to_string
from django.utils import timezone

from django.db import models as db_models
from .models import DocumentTemplate, GeneratedDocument, Checklist, ChecklistItem
from .serializers import (
    DocumentTemplateSerializer, GeneratedDocumentSerializer,
    GeneratedDocumentCreateSerializer, ChecklistSerializer,
    ChecklistCreateSerializer, ChecklistItemSerializer
)


class DocumentTemplateViewSet(viewsets.ReadOnlyModelViewSet):
    """Document templates API"""
    
    queryset = DocumentTemplate.objects.filter(is_active=True)
    serializer_class = DocumentTemplateSerializer
    permission_classes = [AllowAny]
    filterset_fields = ['template_type', 'demarche', 'is_premium']
    
    @action(detail=True, methods=['get'])
    def preview(self, request, pk=None):
        """Preview template fields"""
        template = self.get_object()
        return Response({
            'id': template.id,
            'name': template.name_fr,
            'fields_schema': template.fields_schema
        })


class GeneratedDocumentViewSet(viewsets.ModelViewSet):
    """Generated documents API"""
    
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        return GeneratedDocument.objects.filter(user=self.request.user)
    
    def get_serializer_class(self):
        if self.action == 'create':
            return GeneratedDocumentCreateSerializer
        return GeneratedDocumentSerializer
    
    def perform_create(self, serializer):
        serializer.save(user=self.request.user)
    
    @action(detail=True, methods=['post'])
    def generate_pdf(self, request, pk=None):
        """Generate PDF from filled data"""
        document = self.get_object()
        
        try:
            from .services import PDFGeneratorService
            pdf_service = PDFGeneratorService()
            pdf_service.generate(document)
            
            document.status = 'generated'
            document.save()
            
            return Response({'status': 'success', 'fileUrl': document.generated_file.url})
        except Exception as e:
            return Response(
                {'error': str(e)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
    
    @action(detail=True, methods=['get'])
    def download(self, request, pk=None):
        """Download generated PDF"""
        document = self.get_object()
        
        if not document.generated_file:
            return Response(
                {'error': 'Document not yet generated'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        document.status = 'downloaded'
        document.save()
        
        response = HttpResponse(
            document.generated_file.read(),
            content_type='application/pdf'
        )
        response['Content-Disposition'] = f'attachment; filename="{document.title}.pdf"'
        return response


class ChecklistViewSet(viewsets.ModelViewSet):
    """Checklists API"""
    
    permission_classes = [IsAuthenticated]
    filterset_fields = ['demarche']
    
    def get_queryset(self):
        return Checklist.objects.filter(user=self.request.user)
    
    def get_serializer_class(self):
        if self.action == 'create':
            return ChecklistCreateSerializer
        return ChecklistSerializer
    
    def perform_create(self, serializer):
        checklist = serializer.save(user=self.request.user)
        
        # Auto-create items from demarche required documents
        demarche = checklist.demarche
        for doc in demarche.required_documents.all():
            ChecklistItem.objects.create(
                checklist=checklist,
                title=doc.name,
                description=doc.description,
                order=doc.order
            )
    
    def create(self, request, *args, **kwargs):
        """Override create to return full detail serializer."""
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.perform_create(serializer)
        # Return full detail
        detail_serializer = ChecklistSerializer(
            serializer.instance, context={'request': request}
        )
        return Response(detail_serializer.data, status=status.HTTP_201_CREATED)
    
    @action(detail=True, methods=['post'])
    def check_item(self, request, pk=None):
        """Check/uncheck an item"""
        checklist = self.get_object()
        item_id = request.data.get('item_id')
        is_checked = request.data.get('is_checked', True)
        
        try:
            item = checklist.items.get(id=item_id)
            item.is_checked = is_checked
            item.checked_at = timezone.now() if is_checked else None
            item.save()
            
            # Update checklist completion status
            if checklist.progress == 100:
                checklist.is_completed = True
                checklist.completed_at = timezone.now()
                checklist.save()
            elif checklist.is_completed:
                checklist.is_completed = False
                checklist.completed_at = None
                checklist.save()
            
            return Response(ChecklistItemSerializer(item).data)
        except ChecklistItem.DoesNotExist:
            return Response(
                {'error': 'Item not found'},
                status=status.HTTP_404_NOT_FOUND
            )
    
    @action(detail=True, methods=['post'])
    def add_item(self, request, pk=None):
        """Add a custom item to checklist"""
        checklist = self.get_object()
        title = request.data.get('title', '').strip()
        description = request.data.get('description', '').strip()
        
        if not title:
            return Response(
                {'error': 'Title is required'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        max_order = checklist.items.aggregate(
            max_order=db_models.Max('order')
        )['max_order'] or 0
        
        item = ChecklistItem.objects.create(
            checklist=checklist,
            title=title,
            description=description,
            order=max_order + 1,
        )
        
        # Reset completion if was completed
        if checklist.is_completed:
            checklist.is_completed = False
            checklist.completed_at = None
            checklist.save()
        
        return Response(ChecklistItemSerializer(item).data, status=status.HTTP_201_CREATED)
    
    @action(detail=True, methods=['post'])
    def remove_item(self, request, pk=None):
        """Remove an item from checklist"""
        checklist = self.get_object()
        item_id = request.data.get('item_id')
        
        try:
            item = checklist.items.get(id=item_id)
            item.delete()
            
            # Update checklist completion status
            if checklist.items.count() > 0 and checklist.progress == 100:
                checklist.is_completed = True
                checklist.completed_at = timezone.now()
                checklist.save()
            elif checklist.items.count() == 0:
                checklist.is_completed = False
                checklist.completed_at = None
                checklist.save()
            
            return Response({'status': 'deleted'})
        except ChecklistItem.DoesNotExist:
            return Response(
                {'error': 'Item not found'},
                status=status.HTTP_404_NOT_FOUND
            )


class ChecklistItemViewSet(viewsets.ModelViewSet):
    """Checklist items API"""
    
    serializer_class = ChecklistItemSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        return ChecklistItem.objects.filter(checklist__user=self.request.user)
