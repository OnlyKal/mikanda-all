"""Pre-dossier serializers for MIKANDA API."""

from rest_framework import serializers
from .models import PreDossier, PreDossierDocument, PreDossierNote, Appointment, AccompanimentRequest


class PreDossierNoteSerializer(serializers.ModelSerializer):
    class Meta:
        model = PreDossierNote
        fields = ['id', 'predossier', 'note_type', 'content', 'is_admin_note', 'created_by_admin', 'created_at']
        read_only_fields = ['predossier', 'is_admin_note', 'created_by_admin', 'created_at']


class PreDossierDocumentSerializer(serializers.ModelSerializer):
    required_document_name = serializers.CharField(
        source='required_document.name', read_only=True, default=''
    )

    class Meta:
        model = PreDossierDocument
        fields = [
            'id', 'predossier', 'required_document', 'required_document_name',
            'title', 'file', 'status', 'created_at', 'updated_at',
        ]
        read_only_fields = ['created_at', 'updated_at']


class PreDossierListSerializer(serializers.ModelSerializer):
    demarche_title = serializers.CharField(source='demarche.title', read_only=True)
    documents_count = serializers.IntegerField(source='documents.count', read_only=True)

    class Meta:
        model = PreDossier
        fields = [
            'id', 'title', 'reference_number', 'demarche', 'demarche_title',
            'status', 'target_date', 'documents_count',
            'started_at', 'submitted_at', 'completed_at', 'created_at',
        ]


class PreDossierDetailSerializer(serializers.ModelSerializer):
    demarche_title = serializers.CharField(source='demarche.title', read_only=True)
    demarche_official_cost = serializers.DecimalField(
        source='demarche.official_cost',
        max_digits=10,
        decimal_places=2,
        read_only=True,
        allow_null=True
    )
    demarche_accompaniment_price = serializers.DecimalField(
        source='demarche.accompaniment_price',
        max_digits=10,
        decimal_places=2,
        read_only=True,
        allow_null=True
    )
    documents = PreDossierDocumentSerializer(many=True, read_only=True)
    timeline_notes = PreDossierNoteSerializer(many=True, read_only=True)
    appointments = serializers.SerializerMethodField()
    accompaniment_request = serializers.SerializerMethodField()

    class Meta:
        model = PreDossier
        fields = [
            'id', 'title', 'reference_number', 'demarche', 'demarche_title',
            'demarche_official_cost', 'demarche_accompaniment_price',
            'status', 'notes', 'target_date',
            'documents', 'timeline_notes', 'appointments', 'accompaniment_request',
            'started_at', 'submitted_at', 'completed_at', 'created_at', 'updated_at',
        ]

    def get_appointments(self, obj):
        return AppointmentSerializer(obj.appointments.all(), many=True).data

    def get_accompaniment_request(self, obj):
        try:
            req = obj.accompaniment_request
            return AccompanimentRequestSerializer(req).data
        except AccompanimentRequest.DoesNotExist:
            return None


class PreDossierCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = PreDossier
        fields = ['demarche', 'title', 'target_date', 'notes']


class PreDossierUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = PreDossier
        fields = ['title', 'status', 'target_date', 'notes']


class AppointmentSerializer(serializers.ModelSerializer):
    predossier_title = serializers.CharField(source='predossier.title', read_only=True)

    class Meta:
        model = Appointment
        fields = [
            'id', 'predossier', 'predossier_title', 'title', 'description',
            'location', 'scheduled_date', 'scheduled_time', 'status',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['created_at', 'updated_at']


class AccompanimentRequestSerializer(serializers.ModelSerializer):
    predossier_title = serializers.CharField(source='predossier.title', read_only=True)
    predossier_status = serializers.CharField(source='predossier.status', read_only=True)
    predossier_reference = serializers.CharField(source='predossier.reference_number', read_only=True)
    demarche_title = serializers.CharField(source='predossier.demarche.title', read_only=True)
    accompaniment_price = serializers.DecimalField(
        source='predossier.demarche.accompaniment_price',
        read_only=True,
        max_digits=10,
        decimal_places=2
    )

    class Meta:
        model = AccompanimentRequest
        fields = [
            'id', 'predossier', 'predossier_title', 'predossier_reference', 'predossier_status',
            'demarche_title', 'status', 'message', 'estimated_cost',
            'accompaniment_price', 'reason_for_rejection',
            'payment_phone', 'payment_amount', 'payment_reference',
            'payment_order_number', 'payment_currency', 'payment_status', 'paid_at',
            'requested_at', 'approved_at', 'completed_at', 'updated_at',
        ]
        read_only_fields = [
            'id', 'status', 'estimated_cost', 'reason_for_rejection',
            'payment_phone', 'payment_amount', 'payment_reference',
            'payment_order_number', 'payment_currency', 'payment_status', 'paid_at',
            'approved_at', 'completed_at', 'requested_at', 'updated_at',
        ]


class AccompanimentRequestAdminSerializer(serializers.ModelSerializer):
    """Serializer for admin view - includes user information"""
    predossier_title = serializers.CharField(source='predossier.title', read_only=True)
    predossier_status = serializers.CharField(source='predossier.status', read_only=True)
    predossier_reference = serializers.CharField(source='predossier.reference_number', read_only=True)
    demarche_title = serializers.CharField(source='predossier.demarche.title', read_only=True)
    accompaniment_price = serializers.DecimalField(
        source='predossier.demarche.accompaniment_price',
        read_only=True,
        max_digits=10,
        decimal_places=2
    )
    # User info
    user_id = serializers.UUIDField(source='user.id', read_only=True)
    user_email = serializers.EmailField(source='user.email', read_only=True)
    user_first_name = serializers.CharField(source='user.first_name', read_only=True)
    user_last_name = serializers.CharField(source='user.last_name', read_only=True)
    user_phone = serializers.CharField(source='user.phone_number', read_only=True, default='')

    class Meta:
        model = AccompanimentRequest
        fields = [
            'id', 'predossier', 'predossier_title', 'predossier_reference', 'predossier_status',
            'demarche_title', 'status', 'message', 'estimated_cost',
            'accompaniment_price', 'reason_for_rejection',
            'payment_phone', 'payment_amount', 'payment_reference',
            'payment_order_number', 'payment_currency', 'payment_status', 'paid_at',
            'user_id', 'user_email', 'user_first_name', 'user_last_name', 'user_phone',
            'requested_at', 'approved_at', 'completed_at', 'updated_at',
        ]


class AccompanimentRequestCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = AccompanimentRequest
        fields = ['predossier', 'message']

    def create(self, validated_data):
        request = self.context.get('request')
        validated_data['user'] = request.user
        return super().create(validated_data)
