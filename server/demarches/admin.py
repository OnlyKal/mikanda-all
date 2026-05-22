"""
Demarches admin configuration for MIKANDA
"""

from django.contrib import admin
from .models import (
    Assistance, Category, City, CommonMistake, Demarche, DemarcheHistory,
    DemarcheStep, DemarcheUpdate, FAQ, Province, RequiredDocument, SubmissionLocation,
)


class CityInline(admin.TabularInline):
    model = City
    extra = 1
    fields = ['name', 'name_ln', 'name_en', 'name_sw', 'is_active']


@admin.register(Province)
class ProvinceAdmin(admin.ModelAdmin):
    list_display = ['name', 'code', 'capital', 'is_active']
    list_filter = ['is_active']
    search_fields = ['name', 'code', 'capital']
    inlines = [CityInline]


@admin.register(City)
class CityAdmin(admin.ModelAdmin):
    list_display = ['name', 'province', 'is_active']
    list_filter = ['province', 'is_active']
    search_fields = ['name', 'name_ln', 'name_en']


class DemarcheStepInline(admin.TabularInline):
    model = DemarcheStep
    extra = 1
    fields = ['step_number', 'title', 'title_ln', 'title_en', 'documents_needed', 'location', 'step_duration']


class RequiredDocumentInline(admin.TabularInline):
    model = RequiredDocument
    extra = 1
    fields = ['order', 'name', 'name_ln', 'name_en', 'is_mandatory', 'copies_needed', 'must_be_certified']


class FAQInline(admin.TabularInline):
    model = FAQ
    extra = 1
    fields = ['order', 'question', 'question_ln', 'question_en', 'answer']


class SubmissionLocationInline(admin.TabularInline):
    model = SubmissionLocation
    extra = 1
    fields = ['order', 'name', 'name_ln', 'name_en', 'address', 'commune', 'city', 'phone', 'opening_hours', 'latitude', 'longitude', 'landmark']


class CommonMistakeInline(admin.TabularInline):
    model = CommonMistake
    extra = 1
    fields = ['order', 'title', 'title_ln', 'title_en', 'description']


class AssistanceInline(admin.TabularInline):
    model = Assistance
    extra = 0
    fields = ['contact', 'email', 'useful_links', 'related_documents']


class DemarcheUpdateInline(admin.TabularInline):
    model = DemarcheUpdate
    extra = 0
    fields = ['description', 'updated_at']
    readonly_fields = ['updated_at']


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ['name', 'icon', 'image', 'order', 'is_active']
    list_filter = ['is_active']
    search_fields = ['name', 'name_ln', 'name_en']
    list_editable = ['order', 'is_active']
    ordering = ['order']

    fieldsets = (
        ('Noms', {
            'fields': ('name', 'name_ln', 'name_en')
        }),
        ('Descriptions', {
            'fields': ('description',),
            'classes': ('collapse',)
        }),
        ('Affichage', {
            'fields': ('slug', 'icon', 'image', 'order', 'is_active')
        }),
    )


@admin.register(Demarche)
class DemarcheAdmin(admin.ModelAdmin):
    list_display = ['title', 'category', 'difficulty', 'official_cost', 'accompaniment_price', 'reliability_status', 'is_featured', 'views_count', 'status']
    list_filter = ['category', 'difficulty', 'is_featured', 'status', 'reliability_status']
    search_fields = ['title', 'title_ln', 'title_en', 'description', 'administration']
    list_editable = ['is_featured', 'status']
    autocomplete_fields = ['category', 'city']
    inlines = [
        DemarcheStepInline, RequiredDocumentInline, FAQInline,
        SubmissionLocationInline, CommonMistakeInline,
        AssistanceInline, DemarcheUpdateInline,
    ]

    fieldsets = (
        ('Titres', {
            'fields': ('title', 'title_ln', 'title_en', 'slug')
        }),
        ('Catégorie et difficulté', {
            'fields': ('category', 'city', 'difficulty', 'estimated_time')
        }),
        ('Tarification', {
            'fields': ('official_cost', 'accompaniment_price'),
            'description': 'Coûts associés à cette démarche'
        }),
        ('Descriptions', {
            'fields': ('description', 'description_ln', 'description_en'),
            'classes': ('collapse',)
        }),
        ('Objectif', {
            'fields': ('objective', 'objective_ln', 'objective_en'),
            'classes': ('collapse',)
        }),
        ('Cas d\'utilisation', {
            'fields': ('use_case', 'use_case_ln', 'use_case_en'),
            'classes': ('collapse',)
        }),
        ('Administration', {
            'fields': ('administration', 'schedule')
        }),
        ('Statut', {
            'fields': ('status', 'reliability_status', 'is_featured', 'views_count', 'thumbnail', 'published_at')
        }),
    )


@admin.register(DemarcheHistory)
class DemarcheHistoryAdmin(admin.ModelAdmin):
    list_display = ['user', 'demarche', 'status', 'started_at', 'completed_at']
    list_filter = ['status']
    raw_id_fields = ['user', 'demarche']
    readonly_fields = ['started_at']
