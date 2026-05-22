"""Document serializers for MIKANDA API."""

from rest_framework import serializers
from demarches.serializers import _lang_from_context, _get_translated_field
from .models import DocumentTemplate, GeneratedDocument, Checklist, ChecklistItem


class DocumentTemplateSerializer(serializers.ModelSerializer):
    display_name = serializers.SerializerMethodField()
    demarche_title = serializers.SerializerMethodField()

    class Meta:
        model = DocumentTemplate
        fields = [
            'id', 'name', 'name_fr', 'name_ln', 'name_en', 'display_name',
            'description',
            'template_type', 'demarche', 'demarche_title', 'fields_schema',
            'template_file', 'is_active', 'is_premium', 'created_at', 'updated_at',
        ]

    def get_display_name(self, obj):
        lang = _lang_from_context(self)
        if lang == 'ln' and obj.name_ln:
            return obj.name_ln
        if lang == 'en' and obj.name_en:
            return obj.name_en
        return obj.name_fr or obj.name

    def get_demarche_title(self, obj):
        if not obj.demarche:
            return ''
        lang = _lang_from_context(self)
        return _get_translated_field(obj.demarche, 'title', lang)


class ChecklistItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = ChecklistItem
        fields = ['id', 'checklist', 'title', 'description', 'order', 'is_checked', 'checked_at', 'created_at']
        read_only_fields = ['checked_at', 'created_at']


class ChecklistSerializer(serializers.ModelSerializer):
    items = ChecklistItemSerializer(many=True, read_only=True)
    progress = serializers.IntegerField(read_only=True)
    demarche_title = serializers.SerializerMethodField()

    class Meta:
        model = Checklist
        fields = [
            'id', 'user', 'demarche', 'demarche_title', 'items', 'progress',
            'is_completed', 'completed_at', 'created_at', 'updated_at',
        ]
        read_only_fields = ['user', 'is_completed', 'completed_at', 'progress']

    def get_demarche_title(self, obj):
        if not obj.demarche:
            return ''
        lang = _lang_from_context(self)
        return _get_translated_field(obj.demarche, 'title', lang)


class ChecklistCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Checklist
        fields = ['demarche']


class GeneratedDocumentSerializer(serializers.ModelSerializer):
    template_name = serializers.SerializerMethodField()

    class Meta:
        model = GeneratedDocument
        fields = [
            'id', 'user', 'template', 'template_name', 'title',
            'filled_data', 'generated_file', 'status', 'created_at', 'updated_at',
        ]
        read_only_fields = ['user', 'generated_file', 'status']

    def get_template_name(self, obj):
        if not obj.template:
            return ''
        lang = _lang_from_context(self)
        if lang == 'ln' and obj.template.name_ln:
            return obj.template.name_ln
        if lang == 'en' and obj.template.name_en:
            return obj.template.name_en
        return obj.template.name_fr or obj.template.name


class GeneratedDocumentCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = GeneratedDocument
        fields = ['template', 'title', 'filled_data']
