"""Custom User model for MIKANDA — email-based authentication."""

import secrets

from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.db import models
from django.utils.translation import gettext_lazy as _


class UserManager(BaseUserManager):
    """Custom manager where email is the unique identifier."""

    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError(_("L'adresse email est obligatoire."))
        email = self.normalize_email(email)
        extra_fields.setdefault('username', email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        extra_fields.setdefault('role', 'admin')
        return self.create_user(email, password, **extra_fields)


class User(AbstractUser):
    """Custom user with email as primary login field."""

    ROLE_CHOICES = (
        ('citizen', _('Citoyen')),
        ('agent', _('Agent')),
        ('admin', _('Administrateur')),
    )

    email = models.EmailField(_('adresse email'), unique=True)
    phone = models.CharField(_('téléphone'), max_length=20, blank=True)
    province = models.CharField(_('province'), max_length=100, blank=True)
    city = models.CharField(_('ville'), max_length=100, blank=True)
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='citizen')
    profile_picture = models.ImageField(
        upload_to='profiles/', blank=True, null=True
    )
    national_id = models.CharField(max_length=50, blank=True)
    is_verified = models.BooleanField(default=False)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = []

    objects = UserManager()

    class Meta:
        verbose_name = _('utilisateur')
        verbose_name_plural = _('utilisateurs')

    @property
    def full_name(self):
        return f"{self.first_name} {self.last_name}".strip() or self.email

    def __str__(self):
        return self.email


class APIToken(models.Model):
    """Long-lived API token for developers."""

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='api_token')
    key = models.CharField(max_length=64, unique=True, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)
    last_used = models.DateTimeField(null=True, blank=True)

    class Meta:
        verbose_name = _('jeton API')
        verbose_name_plural = _('jetons API')

    def save(self, *args, **kwargs):
        if not self.key:
            self.key = self.generate_key()
        super().save(*args, **kwargs)

    @staticmethod
    def generate_key():
        return secrets.token_hex(32)

    def regenerate(self):
        self.key = self.generate_key()
        self.save()
        return self.key

    def __str__(self):
        return f"API Token for {self.user.email}"
