from django.contrib import admin
from .models import DocumentTemplate, GeneratedDocument, Checklist, ChecklistItem


class ChecklistItemInline(admin.TabularInline):
    model = ChecklistItem
    extra = 0


@admin.register(DocumentTemplate)
class DocumentTemplateAdmin(admin.ModelAdmin):
    list_display = ['name_fr', 'template_type', 'demarche', 'is_active', 'is_premium']
    list_filter = ['template_type', 'is_active', 'is_premium']
    search_fields = ['name', 'name_fr']


@admin.register(GeneratedDocument)
class GeneratedDocumentAdmin(admin.ModelAdmin):
    list_display = ['title', 'user', 'template', 'status', 'created_at']
    list_filter = ['status']
    search_fields = ['title']


@admin.register(Checklist)
class ChecklistAdmin(admin.ModelAdmin):
    list_display = ['demarche', 'user', 'is_completed', 'created_at']
    list_filter = ['is_completed']
    inlines = [ChecklistItemInline]
