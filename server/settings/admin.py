from django.contrib import admin
from .models import Ministry, Partner, ServiceBooking, ChatbotFAQ, AppSettings, Testimonial


@admin.register(Testimonial)
class TestimonialAdmin(admin.ModelAdmin):
    list_display = ['name', 'role', 'rating', 'order', 'is_active', 'created_at']
    list_filter = ['is_active', 'rating']
    search_fields = ['name', 'role', 'quote']
    list_editable = ['order', 'is_active', 'rating']
    ordering = ['order', '-created_at']


@admin.register(Ministry)
class MinistryAdmin(admin.ModelAdmin):
    list_display = ['name', 'abbreviation', 'is_active']
    list_filter = ['is_active']
    search_fields = ['name']


@admin.register(Partner)
class PartnerAdmin(admin.ModelAdmin):
    list_display = ['name', 'category', 'city', 'is_featured', 'is_verified', 'is_active']
    list_filter = ['category', 'is_featured', 'is_verified', 'is_active', 'city']
    search_fields = ['name', 'address', 'city', 'commune']
    list_editable = ['is_featured', 'is_verified', 'is_active']


@admin.register(ServiceBooking)
class ServiceBookingAdmin(admin.ModelAdmin):
    list_display = ['reference_code', 'user', 'partner', 'service_type', 'scheduled_date', 'status']
    list_filter = ['status', 'scheduled_date']
    search_fields = ['reference_code', 'service_type']
    readonly_fields = ['reference_code', 'created_at']


@admin.register(ChatbotFAQ)
class ChatbotFAQAdmin(admin.ModelAdmin):
    list_display = ['question', 'topic', 'order', 'is_active']
    list_filter = ['topic', 'is_active']
    search_fields = ['question', 'answer', 'keywords']
    list_editable = ['order', 'is_active']


@admin.register(AppSettings)
class AppSettingsAdmin(admin.ModelAdmin):
    list_display = ['app_name', 'app_version', 'maintenance_mode', 'admin_email', 'usd_to_cdf_rate']
    fieldsets = (
        ('Application', {
            'fields': ('app_name', 'app_version', 'maintenance_mode')
        }),
        ('Contact', {
            'fields': ('contact_email', 'admin_email', 'contact_phone')
        }),
        ('Paiements', {
            'fields': ('usd_to_cdf_rate',)
        }),
        ('Contenu', {
            'fields': ('about_text', 'terms_url', 'privacy_url')
        }),
    )
