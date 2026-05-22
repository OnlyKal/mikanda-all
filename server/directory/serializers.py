from rest_framework import serializers
from .models import BusinessCategory, Business, BusinessPost, PostMedia


class BusinessCategorySerializer(serializers.ModelSerializer):
    businesses_count = serializers.SerializerMethodField()

    class Meta:
        model = BusinessCategory
        fields = ['id', 'name', 'slug', 'icon', 'description', 'is_active', 'order', 'businesses_count']

    def get_businesses_count(self, obj):
        return obj.businesses.filter(status='approved').count()


class PostMediaSerializer(serializers.ModelSerializer):
    file_url = serializers.SerializerMethodField()

    class Meta:
        model = PostMedia
        fields = ['id', 'file', 'file_url', 'media_type', 'caption', 'order', 'created_at']
        read_only_fields = ['media_type']

    def get_file_url(self, obj):
        if obj.file:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.file.url)
            return obj.file.url
        return None


class BusinessPostListSerializer(serializers.ModelSerializer):
    """Serializer pour la liste des posts"""
    media_files = PostMediaSerializer(many=True, read_only=True)
    media_count = serializers.SerializerMethodField()
    business_name = serializers.CharField(source='business.name', read_only=True)

    class Meta:
        model = BusinessPost
        fields = [
            'id', 'business', 'business_name', 'title', 'description',
            'is_active', 'views_count', 'media_files', 'media_count',
            'created_at', 'updated_at'
        ]

    def get_media_count(self, obj):
        return obj.media_files.count()


class BusinessPostCreateSerializer(serializers.ModelSerializer):
    """Serializer pour créer/modifier un post"""
    media_files = PostMediaSerializer(many=True, read_only=True)

    class Meta:
        model = BusinessPost
        fields = ['id', 'business', 'title', 'description', 'is_active', 'media_files']
        read_only_fields = ['business']

    def validate(self, data):
        # Vérifier que l'utilisateur est propriétaire de l'entreprise
        # Note: on update, check via instance; on create via action, business is set in save()
        request = self.context.get('request')
        business = self.instance.business if self.instance else data.get('business')
        
        if business and request and hasattr(request, 'user') and request.user.is_authenticated:
            if business.owner != request.user:
                raise serializers.ValidationError("Vous n'êtes pas propriétaire de cette entreprise.")
        
        return data


class BusinessListSerializer(serializers.ModelSerializer):
    """Serializer pour la liste des entreprises"""
    category_name = serializers.CharField(source='category.name', read_only=True)
    category_slug = serializers.CharField(source='category.slug', read_only=True)
    logo_url = serializers.SerializerMethodField()
    posts_count = serializers.SerializerMethodField()
    owner_name = serializers.CharField(source='owner.get_full_name', read_only=True)

    class Meta:
        model = Business
        fields = [
            'id', 'name', 'slug', 'logo', 'logo_url', 'category', 'category_name',
            'category_slug', 'short_description', 'city', 'status', 'is_featured',
            'views_count', 'posts_count', 'owner_name', 'created_at'
        ]

    def get_logo_url(self, obj):
        if obj.logo:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.logo.url)
            return obj.logo.url
        return None

    def get_posts_count(self, obj):
        return obj.posts.filter(is_active=True).count()


class BusinessDetailSerializer(serializers.ModelSerializer):
    """Serializer pour le détail d'une entreprise"""
    category_name = serializers.CharField(source='category.name', read_only=True)
    category_slug = serializers.CharField(source='category.slug', read_only=True)
    logo_url = serializers.SerializerMethodField()
    posts = BusinessPostListSerializer(many=True, read_only=True)
    posts_count = serializers.SerializerMethodField()
    owner_name = serializers.CharField(source='owner.get_full_name', read_only=True)
    is_owner = serializers.SerializerMethodField()

    class Meta:
        model = Business
        fields = [
            'id', 'name', 'slug', 'logo', 'logo_url', 'category', 'category_name',
            'category_slug', 'description', 'short_description',
            'email', 'phone', 'website', 'address', 'city',
            'facebook', 'instagram', 'linkedin', 'twitter',
            'owner', 'owner_name', 'is_owner', 'status', 'is_featured',
            'views_count', 'posts', 'posts_count',
            'created_at', 'updated_at'
        ]

    def get_logo_url(self, obj):
        if obj.logo:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.logo.url)
            return obj.logo.url
        return None

    def get_posts_count(self, obj):
        return obj.posts.filter(is_active=True).count()

    def get_is_owner(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return obj.owner == request.user
        return False


class BusinessCreateSerializer(serializers.ModelSerializer):
    """Serializer pour créer/modifier une entreprise"""

    class Meta:
        model = Business
        fields = [
            'name', 'logo', 'category', 'description', 'short_description',
            'email', 'phone', 'website', 'address', 'city',
            'facebook', 'instagram', 'linkedin', 'twitter'
        ]

    def create(self, validated_data):
        request = self.context.get('request')
        validated_data['owner'] = request.user
        return super().create(validated_data)
