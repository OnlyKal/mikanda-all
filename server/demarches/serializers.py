"""Demarches serializers for MIKANDA API."""

from rest_framework import serializers

from .models import (
    Assistance, Category, CommonMistake, Demarche, DemarcheHistory,
    DemarcheResource, DemarcheUpdate, FAQ, RequiredDocument, Step,
    SubmissionLocation,
)


def _lang_from_context(serializer):
    request = serializer.context.get('request')
    if request is None:
        return 'fr'
    return request.query_params.get('lang', 'fr')


def _get_translated_field(obj, field_name, lang):
    """Helper to get translated field value based on language."""
    if lang == 'sw':
        sw_value = getattr(obj, f'{field_name}_sw', None)
        if sw_value:
            return sw_value
    if lang == 'ln':
        ln_value = getattr(obj, f'{field_name}_ln', None)
        if ln_value:
            return ln_value
    if lang == 'en':
        en_value = getattr(obj, f'{field_name}_en', None)
        if en_value:
            return en_value
    return getattr(obj, field_name, '')


class CategorySerializer(serializers.ModelSerializer):
    demarches_count = serializers.SerializerMethodField()
    display_name = serializers.SerializerMethodField()
    representative_image = serializers.SerializerMethodField()

    class Meta:
        model = Category
        fields = [
            'id', 'name', 'name_ln', 'name_en', 'display_name',
            'description', 'slug', 'icon', 'image', 'order', 'demarches_count',
            'representative_image'
        ]

    def get_demarches_count(self, obj):
        return obj.demarches.filter(status='published').count()

    def get_display_name(self, obj):
        lang = _lang_from_context(self)
        if lang == 'sw' and obj.name_sw:
            return obj.name_sw
        if lang == 'ln' and obj.name_ln:
            return obj.name_ln
        if lang == 'en' and obj.name_en:
            return obj.name_en
        return obj.name

    def get_representative_image(self, obj):
        # Prefer explicit category image uploaded in admin.
        if obj.image:
            request = self.context.get('request')
            image_url = obj.image.url
            return request.build_absolute_uri(image_url) if request else image_url

        demarche_with_thumbnail = (
            obj.demarches.filter(status='published', thumbnail__isnull=False)
            .exclude(thumbnail='')
            .order_by('-is_featured', '-views_count', 'id')
            .first()
        )
        if not demarche_with_thumbnail or not demarche_with_thumbnail.thumbnail:
            return None

        request = self.context.get('request')
        url = demarche_with_thumbnail.thumbnail.url
        return request.build_absolute_uri(url) if request else url


class StepSerializer(serializers.ModelSerializer):
    display_title = serializers.SerializerMethodField()
    display_description = serializers.SerializerMethodField()

    class Meta:
        model = Step
        fields = [
            'id', 'step_number', 'display_title', 'title', 'title_ln', 'title_en',
            'display_description', 'description', 'description_ln', 'description_en',
            'documents_needed', 'location', 'step_duration'
        ]

    def get_display_title(self, obj):
        lang = _lang_from_context(self)
        if lang == 'sw' and obj.title_sw:
            return obj.title_sw
        if lang == 'ln' and obj.title_ln:
            return obj.title_ln
        if lang == 'en' and obj.title_en:
            return obj.title_en
        return obj.title

    def get_display_description(self, obj):
        lang = _lang_from_context(self)
        if lang == 'sw' and obj.description_sw:
            return obj.description_sw
        if lang == 'ln' and obj.description_ln:
            return obj.description_ln
        if lang == 'en' and obj.description_en:
            return obj.description_en
        return obj.description


class RequiredDocumentSerializer(serializers.ModelSerializer):
    display_name = serializers.SerializerMethodField()
    display_description = serializers.SerializerMethodField()

    class Meta:
        model = RequiredDocument
        fields = [
            'id', 'order', 'display_name', 'name', 'name_ln', 'name_en',
            'display_description', 'description', 'description_ln', 'description_en',
            'is_mandatory', 'copies_needed', 'must_be_certified'
        ]

    def get_display_name(self, obj):
        lang = _lang_from_context(self)
        if lang == 'sw' and obj.name_sw:
            return obj.name_sw
        if lang == 'ln' and obj.name_ln:
            return obj.name_ln
        if lang == 'en' and obj.name_en:
            return obj.name_en
        return obj.name

    def get_display_description(self, obj):
        lang = _lang_from_context(self)
        if lang == 'sw' and obj.description_sw:
            return obj.description_sw
        if lang == 'ln' and obj.description_ln:
            return obj.description_ln
        if lang == 'en' and obj.description_en:
            return obj.description_en
        return obj.description


class FAQSerializer(serializers.ModelSerializer):
    display_question = serializers.SerializerMethodField()
    display_answer = serializers.SerializerMethodField()

    class Meta:
        model = FAQ
        fields = [
            'id', 'order', 'display_question', 'question', 'question_ln', 'question_en',
            'display_answer', 'answer', 'answer_ln', 'answer_en', 'is_active'
        ]

    def get_display_question(self, obj):
        lang = _lang_from_context(self)
        if lang == 'sw' and obj.question_sw:
            return obj.question_sw
        if lang == 'ln' and obj.question_ln:
            return obj.question_ln
        if lang == 'en' and obj.question_en:
            return obj.question_en
        return obj.question

    def get_display_answer(self, obj):
        lang = _lang_from_context(self)
        if lang == 'sw' and obj.answer_sw:
            return obj.answer_sw
        if lang == 'ln' and obj.answer_ln:
            return obj.answer_ln
        if lang == 'en' and obj.answer_en:
            return obj.answer_en
        return obj.answer


class DemarcheResourceSerializer(serializers.ModelSerializer):
    class Meta:
        model = DemarcheResource
        fields = ['id', 'resource_type', 'title', 'content', 'url']


class SubmissionLocationSerializer(serializers.ModelSerializer):
    display_name = serializers.SerializerMethodField()

    class Meta:
        model = SubmissionLocation
        fields = [
            'id', 'order', 'display_name', 'name', 'name_ln', 'name_en',
            'address', 'commune', 'city', 'phone', 'opening_hours',
            'latitude', 'longitude', 'landmark'
        ]

    def get_display_name(self, obj):
        lang = _lang_from_context(self)
        if lang == 'sw' and obj.name_sw:
            return obj.name_sw
        if lang == 'ln' and obj.name_ln:
            return obj.name_ln
        if lang == 'en' and obj.name_en:
            return obj.name_en
        return obj.name


class GlobalSubmissionLocationSerializer(SubmissionLocationSerializer):
    """SubmissionLocation with demarche info for global listing."""
    demarche = serializers.IntegerField(source='demarche.id', read_only=True)
    demarche_title = serializers.SerializerMethodField()

    class Meta(SubmissionLocationSerializer.Meta):
        fields = SubmissionLocationSerializer.Meta.fields + [
            'demarche', 'demarche_title'
        ]

    def get_demarche_title(self, obj):
        lang = _lang_from_context(self)
        return _get_translated_field(obj.demarche, 'title', lang)


class CommonMistakeSerializer(serializers.ModelSerializer):
    display_title = serializers.SerializerMethodField()
    display_description = serializers.SerializerMethodField()

    class Meta:
        model = CommonMistake
        fields = [
            'id', 'order', 'display_title', 'title', 'title_ln', 'title_en',
            'display_description', 'description', 'description_ln', 'description_en'
        ]

    def get_display_title(self, obj):
        lang = _lang_from_context(self)
        if lang == 'sw' and obj.title_sw:
            return obj.title_sw
        if lang == 'ln' and obj.title_ln:
            return obj.title_ln
        if lang == 'en' and obj.title_en:
            return obj.title_en
        return obj.title

    def get_display_description(self, obj):
        lang = _lang_from_context(self)
        if lang == 'sw' and obj.description_sw:
            return obj.description_sw
        if lang == 'ln' and obj.description_ln:
            return obj.description_ln
        if lang == 'en' and obj.description_en:
            return obj.description_en
        return obj.description


class DemarcheListSerializer(serializers.ModelSerializer):
    display_title = serializers.SerializerMethodField()
    display_description = serializers.SerializerMethodField()
    category_name = serializers.SerializerMethodField()
    is_favorited = serializers.SerializerMethodField()
    estimated_duration = serializers.CharField(source='estimated_time', read_only=True)

    class Meta:
        model = Demarche
        fields = [
            'id', 'slug', 'display_title', 'title', 'title_ln', 'title_en',
            'display_description', 'description', 'description_ln', 'description_en',
            'category', 'category_name', 'difficulty', 'estimated_time',
            'estimated_duration', 'official_cost', 'accompaniment_price',
            'reliability_status', 'administration',
            'is_featured', 'views_count', 'thumbnail', 'is_favorited'
        ]

    def get_category_name(self, obj):
        if not obj.category:
            return ''
        lang = _lang_from_context(self)
        return _get_translated_field(obj.category, 'name', lang)

    def get_display_title(self, obj):
        lang = _lang_from_context(self)
        if lang == 'sw' and obj.title_sw:
            return obj.title_sw
        if lang == 'ln' and obj.title_ln:
            return obj.title_ln
        if lang == 'en' and obj.title_en:
            return obj.title_en
        return obj.title

    def get_display_description(self, obj):
        lang = _lang_from_context(self)
        if lang == 'sw' and obj.description_sw:
            return obj.description_sw
        if lang == 'ln' and obj.description_ln:
            return obj.description_ln
        if lang == 'en' and obj.description_en:
            return obj.description_en
        return obj.description

    def get_is_favorited(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return DemarcheHistory.objects.filter(
                user=request.user, demarche=obj
            ).exists()
        return False


class AssistanceSerializer(serializers.ModelSerializer):
    class Meta:
        model = Assistance
        fields = ['id', 'contact', 'email', 'useful_links', 'related_documents']


class DemarcheUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = DemarcheUpdate
        fields = ['id', 'description', 'updated_at']


class DemarcheDetailSerializer(DemarcheListSerializer):
    category = CategorySerializer(read_only=True)
    steps = StepSerializer(many=True, read_only=True)
    required_documents = RequiredDocumentSerializer(many=True, read_only=True)
    faqs = FAQSerializer(many=True, read_only=True)
    resources = DemarcheResourceSerializer(many=True, read_only=True)
    submission_locations = SubmissionLocationSerializer(many=True, read_only=True)
    common_mistakes = CommonMistakeSerializer(many=True, read_only=True)
    assistances = AssistanceSerializer(many=True, read_only=True)
    updates = DemarcheUpdateSerializer(many=True, read_only=True)
    display_objective = serializers.SerializerMethodField()
    display_use_case = serializers.SerializerMethodField()

    class Meta(DemarcheListSerializer.Meta):
        fields = DemarcheListSerializer.Meta.fields + [
            'objective', 'objective_ln', 'objective_en', 'display_objective',
            'use_case', 'use_case_ln', 'use_case_en', 'display_use_case',
            'city', 'schedule',
            'status', 'published_at', 'created_at', 'updated_at',
            'category', 'steps', 'required_documents', 'faqs', 'resources',
            'submission_locations', 'common_mistakes', 'assistances', 'updates'
        ]

    def get_display_objective(self, obj):
        lang = _lang_from_context(self)
        if lang == 'sw' and obj.objective_sw:
            return obj.objective_sw
        if lang == 'ln' and obj.objective_ln:
            return obj.objective_ln
        if lang == 'en' and obj.objective_en:
            return obj.objective_en
        return obj.objective

    def get_display_use_case(self, obj):
        lang = _lang_from_context(self)
        if lang == 'sw' and obj.use_case_sw:
            return obj.use_case_sw
        if lang == 'ln' and obj.use_case_ln:
            return obj.use_case_ln
        if lang == 'en' and obj.use_case_en:
            return obj.use_case_en
        return obj.use_case


class DemarcheWriteSerializer(serializers.ModelSerializer):
    """Serializer for admin create/update of demarches."""

    class Meta:
        model = Demarche
        fields = [
            'id', 'title', 'title_ln', 'title_en', 'title_sw', 'slug',
            'description', 'description_ln', 'description_en', 'description_sw',
            'objective', 'objective_ln', 'objective_en', 'objective_sw',
            'use_case', 'use_case_ln', 'use_case_en', 'use_case_sw',
            'category', 'city', 'status', 'difficulty',
            'reliability_status', 'administration', 'schedule',
            'estimated_time', 'is_featured',
        ]
        read_only_fields = ['id']


class DemarcheHistorySerializer(serializers.ModelSerializer):
    demarche_title = serializers.SerializerMethodField()
    demarche_slug = serializers.CharField(source='demarche.slug', read_only=True)
    demarche_category = serializers.SerializerMethodField()

    class Meta:
        model = DemarcheHistory
        fields = [
            'id', 'demarche', 'demarche_title', 'demarche_slug',
            'demarche_category', 'status', 'started_at', 'completed_at'
        ]
        read_only_fields = ['id', 'started_at']

    def get_demarche_title(self, obj):
        lang = _lang_from_context(self)
        return _get_translated_field(obj.demarche, 'title', lang)

    def get_demarche_category(self, obj):
        if not obj.demarche or not obj.demarche.category:
            return ''
        lang = _lang_from_context(self)
        return _get_translated_field(obj.demarche.category, 'name', lang)
