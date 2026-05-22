from django.contrib import admin
from django.utils.html import format_html
from .models import BusinessCategory, Business, BusinessPost, PostMedia


@admin.register(BusinessCategory)
class BusinessCategoryAdmin(admin.ModelAdmin):
    list_display = ['name', 'slug', 'icon', 'is_active', 'order', 'businesses_count']
    list_filter = ['is_active']
    list_editable = ['is_active', 'order']
    search_fields = ['name', 'description']
    prepopulated_fields = {'slug': ('name',)}
    ordering = ['order', 'name']

    def businesses_count(self, obj):
        return obj.businesses.count()
    businesses_count.short_description = "Entreprises"


class PostMediaInline(admin.TabularInline):
    model = PostMedia
    extra = 1
    max_num = 3
    fields = ['file', 'media_type', 'caption', 'order']
    readonly_fields = ['media_type']


class BusinessPostInline(admin.TabularInline):
    model = BusinessPost
    extra = 0
    fields = ['title', 'is_active', 'views_count', 'created_at']
    readonly_fields = ['views_count', 'created_at']
    show_change_link = True


@admin.register(Business)
class BusinessAdmin(admin.ModelAdmin):
    list_display = ['name', 'category', 'city', 'owner', 'status', 'is_featured', 'views_count', 'posts_count', 'logo_preview']
    list_filter = ['status', 'is_featured', 'category', 'city', 'created_at']
    list_editable = ['status', 'is_featured']
    search_fields = ['name', 'description', 'owner__email', 'city']
    prepopulated_fields = {'slug': ('name',)}
    readonly_fields = ['views_count', 'created_at', 'updated_at', 'logo_preview_large']
    autocomplete_fields = ['owner', 'category']
    inlines = [BusinessPostInline]
    date_hierarchy = 'created_at'
    
    fieldsets = (
        ('Informations principales', {
            'fields': ('name', 'slug', 'logo', 'logo_preview_large', 'category', 'description', 'short_description')
        }),
        ('Coordonnées', {
            'fields': ('email', 'phone', 'website', 'address', 'city')
        }),
        ('Réseaux sociaux', {
            'fields': ('facebook', 'instagram', 'linkedin', 'twitter'),
            'classes': ('collapse',)
        }),
        ('Gestion', {
            'fields': ('owner', 'status', 'is_featured', 'views_count')
        }),
        ('Dates', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )

    def posts_count(self, obj):
        return obj.posts.count()
    posts_count.short_description = "Publications"

    def logo_preview(self, obj):
        if obj.logo:
            return format_html('<img src="{}" style="width: 40px; height: 40px; object-fit: cover; border-radius: 4px;" />', obj.logo.url)
        return "-"
    logo_preview.short_description = "Logo"

    def logo_preview_large(self, obj):
        if obj.logo:
            return format_html('<img src="{}" style="max-width: 200px; max-height: 200px; object-fit: contain; border-radius: 8px;" />', obj.logo.url)
        return "Aucun logo"
    logo_preview_large.short_description = "Aperçu du logo"


@admin.register(BusinessPost)
class BusinessPostAdmin(admin.ModelAdmin):
    list_display = ['title', 'business', 'is_active', 'views_count', 'media_count', 'created_at']
    list_filter = ['is_active', 'business__category', 'created_at']
    list_editable = ['is_active']
    search_fields = ['title', 'description', 'business__name']
    autocomplete_fields = ['business']
    inlines = [PostMediaInline]
    date_hierarchy = 'created_at'
    readonly_fields = ['views_count', 'created_at', 'updated_at']

    def media_count(self, obj):
        count = obj.media_files.count()
        return f"{count}/3"
    media_count.short_description = "Médias"


@admin.register(PostMedia)
class PostMediaAdmin(admin.ModelAdmin):
    list_display = ['post', 'media_type', 'caption', 'order', 'preview', 'created_at']
    list_filter = ['media_type', 'created_at']
    search_fields = ['caption', 'post__title', 'post__business__name']
    autocomplete_fields = ['post']
    readonly_fields = ['media_type', 'preview_large']

    def preview(self, obj):
        if obj.media_type == 'image':
            return format_html('<img src="{}" style="width: 50px; height: 50px; object-fit: cover; border-radius: 4px;" />', obj.file.url)
        elif obj.media_type == 'video':
            return "🎥 Vidéo"
        elif obj.media_type == 'pdf':
            return "📄 PDF"
        return "-"
    preview.short_description = "Aperçu"

    def preview_large(self, obj):
        if obj.media_type == 'image':
            return format_html('<img src="{}" style="max-width: 300px; max-height: 300px; object-fit: contain; border-radius: 8px;" />', obj.file.url)
        elif obj.media_type == 'video':
            return format_html('<video src="{}" controls style="max-width: 300px;" />', obj.file.url)
        elif obj.media_type == 'pdf':
            return format_html('<a href="{}" target="_blank">📄 Voir le PDF</a>', obj.file.url)
        return "-"
    preview_large.short_description = "Aperçu"
