"""Settings serializers for MIKANDA API."""

from rest_framework import serializers
from demarches.models import Province, City
from demarches.serializers import _lang_from_context, _get_translated_field
from .models import Ministry, Partner, ServiceBooking, ChatbotFAQ, AppSettings, Testimonial


class CitySerializer(serializers.ModelSerializer):
    display_name = serializers.SerializerMethodField()
    province_name = serializers.SerializerMethodField()

    class Meta:
        model = City
        fields = ['id', 'name', 'name_ln', 'name_en', 'display_name', 'province', 'province_name', 'is_active']

    def get_display_name(self, obj):
        lang = _lang_from_context(self)
        return _get_translated_field(obj, 'name', lang)

    def get_province_name(self, obj):
        if not obj.province:
            return ''
        lang = _lang_from_context(self)
        return _get_translated_field(obj.province, 'name', lang)


class ProvinceListSerializer(serializers.ModelSerializer):
    display_name = serializers.SerializerMethodField()
    cities_count = serializers.IntegerField(source='cities.count', read_only=True)

    class Meta:
        model = Province
        fields = ['id', 'name', 'name_ln', 'name_en', 'display_name', 'code', 'capital', 'cities_count', 'is_active']

    def get_display_name(self, obj):
        lang = _lang_from_context(self)
        return _get_translated_field(obj, 'name', lang)


class ProvinceSerializer(serializers.ModelSerializer):
    display_name = serializers.SerializerMethodField()
    cities = CitySerializer(many=True, read_only=True)

    class Meta:
        model = Province
        fields = ['id', 'name', 'name_ln', 'name_en', 'display_name', 'code', 'capital', 'cities', 'is_active']

    def get_display_name(self, obj):
        lang = _lang_from_context(self)
        return _get_translated_field(obj, 'name', lang)


class MinistrySerializer(serializers.ModelSerializer):
    display_name = serializers.SerializerMethodField()

    class Meta:
        model = Ministry
        fields = [
            'id', 'name', 'name_ln', 'name_en', 'display_name', 'abbreviation',
            'description', 'website', 'phone', 'email', 'address', 'is_active',
        ]

    def get_display_name(self, obj):
        lang = _lang_from_context(self)
        return _get_translated_field(obj, 'name', lang)


class PartnerSerializer(serializers.ModelSerializer):
    category_display = serializers.CharField(source='get_category_display', read_only=True)
    services_list = serializers.SerializerMethodField()

    class Meta:
        model = Partner
        fields = [
            'id', 'name', 'category', 'category_display', 'description',
            'logo', 'website', 'phone', 'email', 'address', 'city', 'commune',
            'latitude', 'longitude', 'is_featured', 'is_verified',
            'banner_image', 'promo_text', 'services', 'services_list',
            'opening_hours', 'landmark', 'is_active',
        ]

    def get_services_list(self, obj):
        if not obj.services:
            return []
        return [s.strip() for s in obj.services.split('\n') if s.strip()]


class ServiceBookingSerializer(serializers.ModelSerializer):
    partner_name = serializers.CharField(source='partner.name', read_only=True)
    demarche_title = serializers.SerializerMethodField()
    status_display = serializers.CharField(source='get_status_display', read_only=True)

    class Meta:
        model = ServiceBooking
        fields = [
            'id', 'partner', 'partner_name', 'demarche', 'demarche_title',
            'service_type', 'description', 'scheduled_date', 'scheduled_time',
            'status', 'status_display', 'notes', 'reference_code',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'reference_code', 'created_at', 'updated_at']

    def get_demarche_title(self, obj):
        if not obj.demarche:
            return None
        lang = _lang_from_context(self)
        return _get_translated_field(obj.demarche, 'title', lang)


class ServiceBookingCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = ServiceBooking
        fields = [
            'partner', 'demarche', 'service_type', 'description',
            'scheduled_date', 'scheduled_time', 'notes',
        ]

    def create(self, validated_data):
        validated_data['user'] = self.context['request'].user
        return super().create(validated_data)


class ChatbotFAQSerializer(serializers.ModelSerializer):
    topic_display = serializers.CharField(source='get_topic_display', read_only=True)
    demarche_id = serializers.IntegerField(source='related_demarche.id', read_only=True, default=None)
    demarche_title = serializers.SerializerMethodField()
    display_question = serializers.SerializerMethodField()
    display_answer = serializers.SerializerMethodField()

    class Meta:
        model = ChatbotFAQ
        fields = [
            'id', 'topic', 'topic_display',
            'question', 'question_ln', 'question_en', 'display_question',
            'answer', 'answer_ln', 'answer_en', 'display_answer',
            'keywords', 'demarche_id', 'demarche_title', 'order',
        ]

    def get_demarche_title(self, obj):
        if not obj.related_demarche:
            return None
        lang = _lang_from_context(self)
        return _get_translated_field(obj.related_demarche, 'title', lang)

    def get_display_question(self, obj):
        lang = _lang_from_context(self)
        return _get_translated_field(obj, 'question', lang)

    def get_display_answer(self, obj):
        lang = _lang_from_context(self)
        return _get_translated_field(obj, 'answer', lang)


class TestimonialSerializer(serializers.ModelSerializer):
    class Meta:
        model = Testimonial
        fields = [
            'id', 'name', 'role', 'quote', 'avatar', 'rating',
            'is_active', 'order', 'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class AppSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = AppSettings
        fields = [
            'app_name', 'app_version', 'maintenance_mode',
            'contact_email', 'admin_email', 'contact_phone', 'about_text',
            'terms_url', 'privacy_url', 'usd_to_cdf_rate', 'updated_at',
        ]
