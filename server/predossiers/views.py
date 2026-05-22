"""
Pre-dossiers views for MIKANDA API
"""
import base64
import binascii
import logging
import uuid
from decimal import Decimal, InvalidOperation

import requests
from rest_framework import viewsets, filters, status
from rest_framework.views import APIView
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from django_filters.rest_framework import DjangoFilterBackend
from django.utils import timezone
from django.conf import settings as django_settings

from .models import PreDossier, PreDossierDocument, PreDossierNote, Appointment, AccompanimentRequest
from .serializers import (
    PreDossierListSerializer, PreDossierDetailSerializer,
    PreDossierCreateSerializer, PreDossierUpdateSerializer,
    PreDossierDocumentSerializer, PreDossierNoteSerializer,
    AppointmentSerializer, AccompanimentRequestSerializer,
    AccompanimentRequestCreateSerializer, AccompanimentRequestAdminSerializer
)

logger = logging.getLogger(__name__)


FLEXPAY_FAILED_KEYWORDS = [
    'échou', 'echou', 'refus', 'failed', 'fail', 'denied', 'declined',
    'invalid', 'annul', 'cancel'
]


def get_first_present(data, keys, default=None):
    for key in keys:
        if isinstance(data, dict) and key in data and data.get(key) is not None:
            return data.get(key)
    return default


def get_flexpay_code(data):
    return str(get_first_present(data, ['code', 'Code'], '')).strip()


def get_flexpay_message(data, transaction=None, default=''):
    return (
        get_first_present(data, ['message', 'Message', 'error', 'Error'])
        or get_first_present(transaction or {}, ['message', 'Message', 'error', 'Error'])
        or default
    )


def extract_flexpay_transaction(data):
    """FlexPay responses vary: transaction may be top-level or nested."""
    if not isinstance(data, dict):
        return {}

    candidates = [
        data.get('transaction'),
        data.get('Transaction'),
        data.get('data'),
        data.get('Data'),
        data.get('result'),
        data.get('Result'),
    ]

    for candidate in candidates:
        if not isinstance(candidate, dict):
            continue
        nested = candidate.get('transaction') or candidate.get('Transaction')
        if isinstance(nested, dict):
            return nested
        if any(key in candidate for key in ['status', 'Status', 'orderNumber', 'OrderNumber', 'reference', 'Reference']):
            return candidate

    return data


def normalize_flexpay_transaction_status(transaction=None, message=''):
    """Return success/failed/pending for the status shapes FlexPay sends."""
    transaction = transaction or {}
    raw_status = str(get_first_present(
        transaction,
        ['status', 'Status', 'transactionStatus', 'TransactionStatus', 'state', 'State'],
        ''
    )).strip().lower()
    normalized_message = str(message or transaction.get('message') or '').lower()

    if raw_status in ['0', 'success', 'successful', 'succeeded', 'paid', 'validated', 'complete', 'completed']:
        return 'success'
    if raw_status in ['1', 'failed', 'failure', 'rejected', 'cancelled', 'canceled', 'denied', 'expired']:
        return 'failed'
    if any(keyword in normalized_message for keyword in FLEXPAY_FAILED_KEYWORDS):
        return 'failed'
    return 'pending'


def record_confirmed_payment(predossier, accompaniment, transaction=None):
    transaction = transaction or {}
    if accompaniment.status == 'in_progress' and predossier.status == 'in_progress':
        if accompaniment.payment_status != 'success':
            accompaniment.payment_status = 'success'
            accompaniment.paid_at = accompaniment.paid_at or timezone.now()
            accompaniment.save(update_fields=['payment_status', 'paid_at', 'updated_at'])
        return

    accompaniment.status = 'in_progress'
    accompaniment.payment_status = 'success'
    accompaniment.paid_at = timezone.now()
    accompaniment.save()

    predossier.status = 'in_progress'
    predossier.save()

    amount = get_first_present(transaction, ['amount', 'amountCustomer', 'Amount', 'AmountCustomer'], accompaniment.payment_amount or '')
    currency = get_first_present(transaction, ['currency', 'Currency'], accompaniment.payment_currency or '')
    provider_reference = get_first_present(transaction, ['provider_reference', 'providerReference', 'ProviderReference'], '')

    PreDossierNote.objects.create(
        predossier=predossier,
        note_type='payment',
        content=(
            f"Paiement FlexPay confirmé - Montant: {amount} {currency} - "
            f"Réf: {accompaniment.payment_reference} - "
            f"Réf opérateur: {provider_reference} - "
            f"Order: {accompaniment.payment_order_number} - "
            f"Tél: {accompaniment.payment_phone}"
        )
    )

    PreDossierNote.objects.create(
        predossier=predossier,
        note_type='accompaniment',
        content="Accompagnement démarré - L'équipe MIKANDA prend en charge votre dossier."
    )

    try:
        logger.info(f"Attempting to send receipt email to {accompaniment.user.email}")
        from .admin import send_receipt_email_to_user
        result = send_receipt_email_to_user(accompaniment)
        if result:
            logger.info(f"Receipt email sent successfully to {accompaniment.user.email} for payment {accompaniment.payment_reference}")
        else:
            logger.warning(f"Receipt email returned False for {accompaniment.user.email}")
    except Exception as e:
        logger.error(f"Failed to send receipt email: {e}")


def record_failed_payment(predossier, accompaniment, transaction=None, message='Paiement échoué ou refusé.'):
    was_already_failed = accompaniment.payment_status == 'failed'
    accompaniment.payment_status = 'failed'
    accompaniment.save(update_fields=['payment_status', 'updated_at'])

    if not was_already_failed:
        PreDossierNote.objects.create(
            predossier=predossier,
            note_type='payment',
            content=(
                f"Paiement FlexPay échoué - {message} - "
                f"Réf: {accompaniment.payment_reference} - "
                f"Order: {accompaniment.payment_order_number} - "
                f"Tél: {accompaniment.payment_phone}"
            )
        )


class PreDossierViewSet(viewsets.ModelViewSet):
    """Pre-dossiers API"""
    
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['status', 'priority', 'demarche']
    search_fields = ['title', 'reference_number']
    ordering_fields = ['created_at', 'target_date', 'priority']
    ordering = ['-created_at']
    
    def get_queryset(self):
        return PreDossier.objects.filter(user=self.request.user)
    
    def get_serializer_class(self):
        if self.action == 'create':
            return PreDossierCreateSerializer
        if self.action in ['update', 'partial_update']:
            return PreDossierUpdateSerializer
        if self.action == 'retrieve':
            return PreDossierDetailSerializer
        return PreDossierListSerializer
    
    def perform_create(self, serializer):
        predossier = serializer.save(user=self.request.user)
        
        # Create notes for timeline
        PreDossierNote.objects.create(
            predossier=predossier,
            note_type='progress',
            content='Pré-dossier créé'
        )
        
        # Auto-create document entries from demarche required documents
        for doc in predossier.demarche.required_documents.all():
            PreDossierDocument.objects.create(
                predossier=predossier,
                required_document=doc,
                title=doc.name
            )

    def _get_awaiting_payment_accompaniment(self, predossier):
        try:
            accompaniment = predossier.accompaniment_request
        except AccompanimentRequest.DoesNotExist:
            return None, Response(
                {'error': 'Aucune demande d’accompagnement trouvée pour ce pré-dossier.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if accompaniment.status != 'awaiting_payment':
            return None, Response(
                {'error': f'Paiement indisponible pour le statut actuel: {accompaniment.status}.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        return accompaniment, None

    def _calculate_payment_amount(self, predossier):
        demarche = predossier.demarche
        official_cost = Decimal(str(demarche.official_cost or 0))
        accompaniment_price = Decimal(str(demarche.accompaniment_price or 0))
        return official_cost + accompaniment_price

    def _get_flexpay_amount(self, amount, currency):
        if currency != 'CDF':
            return amount, Decimal('1')

        from settings.models import AppSettings
        rate = Decimal(str(AppSettings.get_settings().usd_to_cdf_rate or 1))
        if rate <= 0:
            rate = Decimal('1')
        return (amount * rate).quantize(Decimal('1')), rate

    def _generate_flexpay_reference(self):
        return f"TRANS-{uuid.uuid4().hex[:12].upper()}/{timezone.now().strftime('%y')}"

    def _get_flexpay_authorization(self):
        token = getattr(django_settings, 'FLEXPAY_TOKEN_AUTH', '').strip()
        if not token or '<COLLE_ICI' in token:
            return None, Response(
                {'error': 'Configuration FlexPay manquante côté serveur.'},
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )

        if not token.startswith('Bearer '):
            return None, Response(
                {'error': 'Token FlexPay mal configuré: il doit commencer par "Bearer ".'},
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )

        jwt_token = token.removeprefix('Bearer ').strip()
        parts = jwt_token.split('.')
        if len(parts) != 3:
            return None, Response(
                {'error': 'Token FlexPay mal configuré: format JWT invalide.'},
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )

        try:
            for part in parts:
                padded = part + ('=' * (-len(part) % 4))
                base64.urlsafe_b64decode(padded.encode('ascii'))
        except (UnicodeEncodeError, binascii.Error, ValueError):
            return None, Response(
                {'error': 'Token FlexPay mal configuré: valeur JWT invalide.'},
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )

        return token, None

    def _record_confirmed_payment(self, predossier, accompaniment, transaction=None):
        record_confirmed_payment(predossier, accompaniment, transaction)
    
    def perform_update(self, serializer):
        old_status = self.get_object().status
        instance = serializer.save()
        
        # Add note if status changed
        if instance.status != old_status:
            PreDossierNote.objects.create(
                predossier=instance,
                note_type='progress',
                content=f'Statut changé: {instance.get_status_display()}'
            )
            
            # Update timestamps
            if instance.status == 'in_progress' and not instance.started_at:
                instance.started_at = timezone.now()
            elif instance.status == 'submitted':
                instance.submitted_at = timezone.now()
            elif instance.status == 'completed':
                instance.completed_at = timezone.now()
            instance.save()
    
    def _send_note_email_to_admin(self, predossier, note):
        """Send email notification to admin when a note/reminder/progress is added."""
        try:
            from settings.models import AppSettings
            from django.core.mail import EmailMultiAlternatives
            
            app_settings = AppSettings.get_settings()
            admin_email = app_settings.admin_email
            if not admin_email:
                logger.info("No admin email configured, skipping notification")
                return
            
            user = predossier.user
            
            # Map note types to display names and icons
            note_type_config = {
                'progress': {'label': 'Progression', 'icon': '📈', 'color': '#374f71'},
                'reminder': {'label': 'Rappel', 'icon': '⏰', 'color': '#a05e4b'},
                'note': {'label': 'Note', 'icon': '📝', 'color': '#492b27'}
            }
            config = note_type_config.get(note.note_type, note_type_config['note'])
            note_type_display = config['label']
            note_icon = config['icon']
            note_color = config['color']
            
            subject = f"[MIKANDA] Nouvelle {note_type_display} - Pré-dossier {predossier.reference_number}"
            
            demarche_title = predossier.demarche.title if predossier.demarche else 'N/A'
            user_name = user.full_name or user.username
            user_phone = getattr(user, 'phone', None) or 'Non renseigné'
            note_date = note.created_at.strftime('%d/%m/%Y à %H:%M')
            
            # Plain text version
            plain_message = f"""
Bonjour,

Un utilisateur a ajouté une {note_type_display.lower()} à son pré-dossier.

PRÉ-DOSSIER
- Référence: {predossier.reference_number}
- Titre: {predossier.title}
- Démarche: {demarche_title}
- Statut: {predossier.get_status_display()}

UTILISATEUR
- Nom: {user_name}
- Email: {user.email}
- Téléphone: {user_phone}

{note_type_display.upper()}
- Contenu: {note.content}
- Date: {note_date}

---
MIKANDA - Plateforme d'Orientation Administrative RDC
            """
            
            # Logo URL (production)
            logo_url = "https://admin.mikanda.app/media/icon.png"
            
            # Note type labels (no emojis)
            note_type_labels = {
                'progress': 'Progression',
                'reminder': 'Rappel',
                'note': 'Note'
            }
            note_label = note_type_labels.get(note.note_type, 'Note')
            
            # HTML version - Clean Modern Design (no tables)
            from datetime import datetime
            current_year = datetime.now().year
            
            html_message = f'''
<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{subject}</title>
</head>

<body style="margin:0; padding:0; background-color:#f4f6f9; font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif;">

<div style="max-width:600px; margin:0 auto; padding:40px 20px;">

    <!-- MAIN CARD -->
    <div style="background:#ffffff; border-radius:16px; overflow:hidden; box-shadow:0 4px 20px rgba(0,0,0,0.08);">
        
        <!-- HEADER -->
        <div style="padding:32px 32px 24px; text-align:center; border-bottom:1px solid #eef1f5;">
            <img src="{logo_url}" width="56" height="56" style="display:block; margin:0 auto 14px; border-radius:12px;">
            <h1 style="margin:0; font-size:22px; font-weight:700; letter-spacing:2px; color:#1a1f36;">MIKANDA</h1>
            <p style="margin:6px 0 0; font-size:12px; color:#6b7c93; letter-spacing:0.5px;">Plateforme d'orientation administrative</p>
        </div>
        
        <!-- CONTENT -->
        <div style="padding:32px;">
            
            <!-- GREETING -->
            <p style="margin:0 0 28px; font-size:15px; color:#1a1f36; line-height:1.7;">
                Bonjour, nous avons une nouvelle <strong style="color:{note_color};">{note_label.lower()}</strong>.
            </p>
            
            <!-- PRE-DOSSIER SECTION -->
            <div style="margin-bottom:24px; padding-bottom:24px; border-bottom:2px dotted #e3e8ee;">
                <p style="margin:0 0 4px; font-size:13px; color:#6b7c93;">No Ref Predossier :</p>
                <p style="margin:0 0 16px; font-size:16px; font-weight:600; color:#1a1f36;">{predossier.reference_number}</p>
                
                <p style="margin:0 0 4px; font-size:13px; color:#6b7c93;">Titre :</p>
                <p style="margin:0 0 16px; font-size:15px; color:#2d3748;">{predossier.title}</p>
                
                <p style="margin:0 0 4px; font-size:13px; color:#6b7c93;">Démarche :</p>
                <p style="margin:0; font-size:15px; color:#2d3748;">{demarche_title}</p>
            </div>
            
            <!-- USER SECTION -->
            <div style="margin-bottom:24px; padding-bottom:24px; border-bottom:2px dashed #e3e8ee;">
                <p style="margin:0 0 16px; font-size:12px; font-weight:600; color:#6b7c93; text-transform:uppercase; letter-spacing:1px;">Client / Utilisateur</p>
                
                <p style="margin:0 0 4px; font-size:13px; color:#6b7c93;">Nom :</p>
                <p style="margin:0 0 14px; font-size:15px; font-weight:600; color:#1a1f36;">{user_name}</p>
                
                <p style="margin:0 0 4px; font-size:13px; color:#6b7c93;">Email :</p>
                <p style="margin:0 0 14px; font-size:15px; color:#2d3748;"><a href="mailto:{user.email}" style="color:#3581B8; text-decoration:none;">{user.email}</a></p>
                
                <p style="margin:0 0 4px; font-size:13px; color:#6b7c93;">Téléphone :</p>
                <p style="margin:0; font-size:15px; color:#2d3748;">{user_phone}</p>
            </div>
            
            <!-- NOTE CONTENT -->
            <div style="margin-bottom:8px;">
                <p style="margin:0 0 16px; font-size:12px; font-weight:600; color:#6b7c93; text-transform:uppercase; letter-spacing:1px;">Contenu de la {note_label}</p>
                
                <div style="background:#f8fafc; border-left:4px solid {note_color}; border-radius:0 8px 8px 0; padding:20px;">
                    <p style="margin:0; font-size:15px; color:#2d3748; line-height:1.7; ">"{note.content}"</p>
                </div>
                
                <p style="margin:16px 0 0; font-size:13px; color:#9ca3af;">{note_date}</p>
            </div>
            
        </div>
        
        <!-- FOOTER -->
        <div style="background:#C2E5FE; padding:24px 32px; text-align:center;">
            <p style="margin:0 0 12px; font-size:13px;">
                <a href="https://www.mikanda.app" style="color:#3581B8; text-decoration:none; font-weight:500;">Site web</a>
                <span style="color:#3581B8; margin:0 10px;">|</span>
                <a href="mailto:contact@mikanda.app" style="color:#3581B8; text-decoration:none; font-weight:500;">Contact</a>
                <span style="color:#3581B8; margin:0 10px;">|</span>
                <a href="https://www.mikanda.app/help" style="color:#3581B8; text-decoration:none; font-weight:500;">Aide</a>
            </p>
            <p style="margin:0; font-size:12px; color:#3581B8;">
                Message automatique - merci de ne pas répondre<br>
                © {current_year} MIKANDA-RDC | MAISON ALTA
            </p>
        </div>
        
    </div>

</div>

</body>
</html>
'''
            
            # Send email with both plain text and HTML
            email = EmailMultiAlternatives(
                subject=subject,
                body=plain_message,
                from_email=django_settings.DEFAULT_FROM_EMAIL,
                to=[admin_email]
            )
            email.attach_alternative(html_message, "text/html")
            email.send(fail_silently=False)
            
            logger.info(f"Note notification email sent to {admin_email}")
        except Exception as e:
            logger.error(f"Failed to send note notification email: {e}")
            import traceback
            traceback.print_exc()
    
    @action(detail=True, methods=['post'])
    def add_note(self, request, pk=None):
        """Add a note to the pre-dossier"""
        predossier = self.get_object()
        serializer = PreDossierNoteSerializer(data=request.data)
        
        if serializer.is_valid():
            note = serializer.save(predossier=predossier)
            # Send email to admin in background thread (non-blocking)
            import threading
            from django import db

            def _send_email_bg(pd, n):
                try:
                    db.close_old_connections()
                    self._send_note_email_to_admin(pd, n)
                except Exception as e:
                    logger.error(f"Background email thread failed: {e}")

            threading.Thread(target=_send_email_bg, args=(predossier, note), daemon=True).start()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    
    @action(detail=True, methods=['get'])
    def timeline(self, request, pk=None):
        """Get timeline/notes for a pre-dossier"""
        predossier = self.get_object()
        notes = predossier.timeline_notes.all()
        serializer = PreDossierNoteSerializer(notes, many=True)
        return Response(serializer.data)
    
    @action(detail=True, methods=['post'])
    def submit(self, request, pk=None):
        """Submit a pre-dossier"""
        predossier = self.get_object()
        if predossier.status == 'submitted':
            return Response(
                {'detail': 'Ce pré-dossier a déjà été soumis.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        old_status = predossier.status
        predossier.status = 'submitted'
        predossier.submitted_at = timezone.now()
        predossier.save()
        PreDossierNote.objects.create(
            predossier=predossier,
            note_type='progress',
            content='Pré-dossier soumis'
        )
        return Response(PreDossierDetailSerializer(predossier).data)

    @action(detail=True, methods=['post'])
    def add_document(self, request, pk=None):
        """Add/upload a document to the pre-dossier"""
        predossier = self.get_object()
        
        if 'file' not in request.FILES:
            return Response(
                {'error': 'No file provided'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        title = request.data.get('title', request.FILES['file'].name)
        doc = PreDossierDocument.objects.create(
            predossier=predossier,
            title=title,
            file=request.FILES['file'],
            status='uploaded',
        )
        
        # Add note to timeline
        PreDossierNote.objects.create(
            predossier=predossier,
            note_type='progress',
            content=f'Document ajouté: {title}'
        )
        
        return Response(
            PreDossierDocumentSerializer(doc).data,
            status=status.HTTP_201_CREATED
        )

    @action(detail=False, methods=['get'])
    def stats(self, request):
        """Get pre-dossier statistics"""
        queryset = self.get_queryset()
        return Response({
            'total': queryset.count(),
            'not_started': queryset.filter(status='not_started').count(),
            'in_progress': queryset.filter(status='in_progress').count(),
            'documents_ready': queryset.filter(status='documents_ready').count(),
            'submitted': queryset.filter(status='submitted').count(),
            'completed': queryset.filter(status='completed').count(),
        })

    @action(detail=True, methods=['post'])
    def start_flexpay_payment(self, request, pk=None):
        """Start a FlexPay mobile money payment without exposing the FlexPay token."""
        predossier = self.get_object()
        accompaniment, error_response = self._get_awaiting_payment_accompaniment(predossier)
        if error_response:
            return error_response

        phone = str(request.data.get('phone', '')).strip().replace(' ', '')
        currency = str(request.data.get('currency', '')).strip().upper()
        payment_type = request.data.get('type', 1)

        if not phone or not phone.isdigit() or len(phone) < 10:
            return Response(
                {'error': 'Numéro de téléphone invalide.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            payment_type = int(payment_type)
        except (TypeError, ValueError):
            return Response(
                {'error': 'Type de paiement invalide.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if payment_type not in [1, 2]:
            return Response(
                {'error': 'Type de paiement invalide. Utilisez 1 pour Mobile Money ou 2 pour Carte bancaire.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if currency not in ['CDF', 'USD']:
            return Response(
                {'error': 'Devise invalide. Choisissez CDF ou USD.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        token, error_response = self._get_flexpay_authorization()
        if error_response:
            return error_response

        try:
            amount = self._calculate_payment_amount(predossier)
        except (InvalidOperation, TypeError):
            return Response(
                {'error': 'Montant de paiement invalide.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if amount <= 0:
            return Response(
                {'error': 'Montant de paiement indisponible.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        flexpay_amount, exchange_rate = self._get_flexpay_amount(amount, currency)

        reference = self._generate_flexpay_reference()
        payload = {
            'merchant': getattr(django_settings, 'FLEXPAY_MERCHANT', 'MAISON_ALTA'),
            'type': str(payment_type),
            'reference': reference,
            'phone': phone,
            'amount': str(flexpay_amount.quantize(Decimal('1')) if flexpay_amount == flexpay_amount.to_integral() else flexpay_amount),
            'currency': currency,
            'callbackUrl': getattr(django_settings, 'FLEXPAY_CALLBACK_URL', django_settings.SITE_URL),
        }

        try:
            flexpay_response = requests.post(
                django_settings.FLEXPAY_PAYMENT_URL,
                json=payload,
                headers={'Authorization': token, 'Content-Type': 'application/json'},
                timeout=getattr(django_settings, 'FLEXPAY_TIMEOUT', 20),
            )
            flexpay_response.raise_for_status()
            data = flexpay_response.json()
        except requests.HTTPError as exc:
            logger.error(f"FlexPay payment HTTP error: {exc}")
            response = getattr(exc, 'response', None)
            flexpay_error = None
            if response is not None:
                try:
                    flexpay_error = response.json()
                except ValueError:
                    flexpay_error = {'message': response.text}

            if response is not None and response.status_code in [401, 403]:
                return Response(
                    {'error': 'Token FlexPay invalide ou expiré côté serveur.'},
                    status=status.HTTP_502_BAD_GATEWAY
                )

            flexpay_message = None
            if isinstance(flexpay_error, dict):
                flexpay_message = flexpay_error.get('message') or flexpay_error.get('error')

            return Response(
                {
                    'error': flexpay_message or 'FlexPay a refusé la requête de paiement.',
                    'flexpay': flexpay_error,
                },
                status=status.HTTP_502_BAD_GATEWAY
            )
        except requests.RequestException as exc:
            logger.error(f"FlexPay payment request failed: {exc}")
            return Response(
                {'error': 'Impossible de contacter FlexPay. Réessayez dans quelques instants.'},
                status=status.HTTP_502_BAD_GATEWAY
            )
        except ValueError:
            return Response(
                {'error': 'Réponse FlexPay invalide.'},
                status=status.HTTP_502_BAD_GATEWAY
            )

        if get_flexpay_code(data) != '0':
            accompaniment.payment_phone = phone
            accompaniment.payment_amount = flexpay_amount
            accompaniment.payment_reference = reference
            accompaniment.payment_currency = currency
            accompaniment.payment_status = 'failed'
            accompaniment.save()

            message = get_flexpay_message(data, default='FlexPay a refusé la demande de paiement.')
            PreDossierNote.objects.create(
                predossier=predossier,
                note_type='payment',
                content=f"Paiement FlexPay échoué - {message} - Réf: {reference} - Tél: {phone}"
            )
            return Response(
                {
                    'success': False,
                    'status': 'failed',
                    'error': message,
                    'message': message,
                    'reference': reference,
                    'flexpay': data,
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        payment_transaction = extract_flexpay_transaction(data)
        order_number = (
            get_first_present(payment_transaction, ['orderNumber', 'OrderNumber', 'order_number'])
            or get_first_present(data, ['orderNumber', 'OrderNumber', 'order_number'])
        )
        if not order_number:
            return Response(
                {'error': 'FlexPay n’a pas retourné de numéro de commande.'},
                status=status.HTTP_502_BAD_GATEWAY
            )

        accompaniment.payment_phone = phone
        accompaniment.payment_amount = flexpay_amount
        accompaniment.payment_reference = reference
        accompaniment.payment_order_number = order_number
        accompaniment.payment_currency = currency
        accompaniment.payment_status = 'pending'
        accompaniment.save()

        PreDossierNote.objects.create(
            predossier=predossier,
            note_type='payment',
            content=(
                f"Paiement FlexPay initié - Montant: {flexpay_amount} {currency} - "
                f"Montant source: {amount} USD - Taux: {exchange_rate} - "
                f"Réf: {reference} - Order: {order_number}"
            )
        )

        return Response({
            'success': True,
            'message': get_flexpay_message(data) or 'Paiement envoyé. Veuillez valider le push mobile money.',
            'orderNumber': order_number,
            'reference': reference,
            'providerReference': (
                get_first_present(payment_transaction, ['provider_reference', 'providerReference', 'ProviderReference'])
                or get_first_present(data, ['provider_reference', 'providerReference', 'ProviderReference'])
            ),
            'amount': str(flexpay_amount),
            'sourceAmount': str(amount),
            'exchangeRate': str(exchange_rate),
            'currency': currency,
            'status': 'pending',
        })

    @action(detail=True, methods=['get'], url_path='check_flexpay_payment/(?P<order_number>[^/.]+)')
    def check_flexpay_payment(self, request, pk=None, order_number=None):
        """Check a FlexPay transaction status through the backend."""
        predossier = self.get_object()
        try:
            accompaniment = predossier.accompaniment_request
        except AccompanimentRequest.DoesNotExist:
            return Response(
                {'error': 'Aucune demande d’accompagnement trouvée pour ce pré-dossier.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if not order_number:
            order_number = accompaniment.payment_order_number

        if not order_number:
            return Response(
                {'error': 'Numéro de transaction introuvable.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if accompaniment.payment_order_number and accompaniment.payment_order_number != order_number:
            return Response(
                {'error': 'Ce numéro de transaction ne correspond pas à ce pré-dossier.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        token, error_response = self._get_flexpay_authorization()
        if error_response:
            return error_response

        url = django_settings.FLEXPAY_CHECK_URL.format(orderNumber=order_number)

        try:
            flexpay_response = requests.get(
                url,
                headers={'Authorization': token},
                timeout=getattr(django_settings, 'FLEXPAY_TIMEOUT', 20),
            )
            flexpay_response.raise_for_status()
            data = flexpay_response.json()
        except requests.HTTPError as exc:
            logger.error(f"FlexPay check HTTP error: {exc}")
            response = getattr(exc, 'response', None)
            if response is not None and response.status_code in [401, 403]:
                return Response(
                    {'error': 'Token FlexPay invalide ou expiré côté serveur.'},
                    status=status.HTTP_502_BAD_GATEWAY
                )
            return Response(
                {'error': 'FlexPay a refusé la vérification de paiement.'},
                status=status.HTTP_502_BAD_GATEWAY
            )
        except requests.RequestException as exc:
            logger.error(f"FlexPay check request failed: {exc}")
            return Response(
                {'error': 'Impossible de vérifier le paiement pour le moment.'},
                status=status.HTTP_502_BAD_GATEWAY
            )
        except ValueError:
            return Response(
                {'error': 'Réponse FlexPay invalide.'},
                status=status.HTTP_502_BAD_GATEWAY
            )

        if get_flexpay_code(data) != '0':
            message = get_flexpay_message(data, default='Erreur retournée par FlexPay.')
            logger.warning(f"FlexPay check returned an error for {order_number}: {data}")
            record_failed_payment(predossier, accompaniment, message=message)
            return Response({
                'success': False,
                'status': 'failed',
                'message': message,
                'flexpay': data,
            })

        transaction = extract_flexpay_transaction(data)
        message = get_flexpay_message(data, transaction)
        transaction_status = normalize_flexpay_transaction_status(transaction, message)

        if transaction_status == 'success':
            self._record_confirmed_payment(predossier, accompaniment, transaction)
            return Response({
                'success': True,
                'status': 'success',
                'message': 'Paiement réussi.',
                'transaction': transaction,
            })

        if transaction_status == 'failed':
            record_failed_payment(predossier, accompaniment, transaction)
            return Response({
                'success': False,
                'status': 'failed',
                'message': 'Paiement échoué ou refusé.',
                'transaction': transaction,
            })

        accompaniment.payment_status = 'pending'
        accompaniment.save(update_fields=['payment_status', 'updated_at'])
        return Response({
            'success': False,
            'status': 'pending',
                'message': message or 'Paiement en attente de validation.',
                'transaction': transaction,
            })

    @action(detail=True, methods=['post'])
    def simulate_payment(self, request, pk=None):
        """Simulate a payment for accompaniment (dev/test only)"""
        predossier = self.get_object()
        phone = request.data.get('phone')
        
        if not phone:
            return Response(
                {'error': 'Phone number is required'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Check if there's an accompaniment request awaiting payment
        try:
            accompaniment = predossier.accompaniment_request
        except AccompanimentRequest.DoesNotExist:
            return Response(
                {'error': 'No accompaniment request found for this pre-dossier'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        if accompaniment.status != 'awaiting_payment':
            return Response(
                {'error': f'Accompaniment request status is {accompaniment.status}, expected awaiting_payment'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Calculate total amount
        demarche = predossier.demarche
        official_cost = demarche.official_cost or 0
        accompaniment_price = demarche.accompaniment_price or 0
        total_amount = official_cost + accompaniment_price
        
        # Generate payment reference
        import uuid as uuid_module
        payment_ref = f'PAY-{uuid_module.uuid4().hex[:8].upper()}'
        
        # Record payment details
        accompaniment.payment_phone = phone
        accompaniment.payment_amount = total_amount
        accompaniment.payment_reference = payment_ref
        accompaniment.paid_at = timezone.now()
        accompaniment.status = 'in_progress'
        accompaniment.save()
        
        # Update predossier status
        predossier.status = 'in_progress'
        predossier.save()
        
        # Add payment note to timeline
        PreDossierNote.objects.create(
            predossier=predossier,
            note_type='payment',
            content=f'Paiement confirmé - Montant: {total_amount} USD - Réf: {payment_ref} - Tél: {phone}'
        )
        
        # Add accompaniment start note
        PreDossierNote.objects.create(
            predossier=predossier,
            note_type='accompaniment',
            content='Accompagnement démarré - L\'équipe MIKANDA prend en charge votre dossier.'
        )
        
        # Send receipt email to user
        try:
            logger.info(f"Attempting to send receipt email to {accompaniment.user.email}")
            from .admin import send_receipt_email_to_user
            result = send_receipt_email_to_user(accompaniment)
            if result:
                logger.info(f"Receipt email sent successfully to {accompaniment.user.email} for payment {payment_ref}")
            else:
                logger.warning(f"Receipt email returned False for {accompaniment.user.email}")
        except Exception as e:
            logger.error(f"Failed to send receipt email: {e}")
            import traceback
            traceback.print_exc()
        
        return Response({
            'success': True,
            'message': 'Payment recorded successfully',
            'payment_reference': payment_ref,
            'payment_amount': str(total_amount),
            'accompaniment_status': accompaniment.status,
            'predossier_status': predossier.status
        })


class FlexPayCallbackView(APIView):
    """Receive FlexPay server-to-server payment status notifications."""

    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        data = request.data if isinstance(request.data, dict) else {}
        transaction = extract_flexpay_transaction(data)
        order_number = (
            transaction.get('orderNumber')
            or transaction.get('OrderNumber')
            or transaction.get('order_number')
            or data.get('orderNumber')
            or data.get('OrderNumber')
            or data.get('order_number')
        )
        reference = transaction.get('reference') or transaction.get('Reference') or data.get('reference') or data.get('Reference')

        accompaniment = None
        if order_number:
            accompaniment = AccompanimentRequest.objects.filter(payment_order_number=order_number).select_related('predossier', 'user').first()
        if not accompaniment and reference:
            accompaniment = AccompanimentRequest.objects.filter(payment_reference=reference).select_related('predossier', 'user').first()
        if not accompaniment:
            logger.warning(f"FlexPay callback could not match payment: {data}")
            return Response({'success': False, 'message': 'Transaction inconnue.'}, status=status.HTTP_404_NOT_FOUND)

        message = get_flexpay_message(data, transaction)

        if get_flexpay_code(data) and get_flexpay_code(data) != '0':
            logger.warning(f"FlexPay callback returned an error for {order_number or reference}: {data}")
            record_failed_payment(accompaniment.predossier, accompaniment, transaction, message or 'Paiement échoué.')
            return Response({'success': True, 'status': 'failed', 'message': message or 'Paiement échoué.'})

        payment_status = normalize_flexpay_transaction_status(transaction, message)

        if payment_status == 'success':
            record_confirmed_payment(accompaniment.predossier, accompaniment, transaction)
            return Response({'success': True, 'status': 'success', 'message': 'Paiement confirmé.'})

        if payment_status == 'failed':
            record_failed_payment(accompaniment.predossier, accompaniment, transaction, message or 'Paiement échoué ou refusé.')
            return Response({'success': True, 'status': 'failed', 'message': message or 'Paiement échoué ou refusé.'})

        accompaniment.payment_status = 'pending'
        accompaniment.save(update_fields=['payment_status', 'updated_at'])
        return Response({'success': True, 'status': 'pending', 'message': message or 'Paiement en attente.'})


class PreDossierDocumentViewSet(viewsets.ModelViewSet):
    """Pre-dossier documents API"""
    
    serializer_class = PreDossierDocumentSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        return PreDossierDocument.objects.filter(predossier__user=self.request.user)
    
    @action(detail=True, methods=['post'])
    def upload(self, request, pk=None):
        """Upload a document file"""
        document = self.get_object()
        
        if 'file' not in request.FILES:
            return Response(
                {'error': 'No file provided'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        document.file = request.FILES['file']
        document.status = 'uploaded'
        document.save()
        
        # Add note to predossier
        PreDossierNote.objects.create(
            predossier=document.predossier,
            note_type='progress',
            content=f'Document téléchargé: {document.title}'
        )
        
        return Response(PreDossierDocumentSerializer(document).data)


class AppointmentViewSet(viewsets.ModelViewSet):
    """Appointments API"""
    
    serializer_class = AppointmentSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ['status', 'predossier']
    ordering_fields = ['scheduled_date', 'scheduled_time']
    ordering = ['scheduled_date', 'scheduled_time']
    
    def get_queryset(self):
        return Appointment.objects.filter(predossier__user=self.request.user)
    
    def perform_create(self, serializer):
        appointment = serializer.save()
        
        # Add note to predossier
        PreDossierNote.objects.create(
            predossier=appointment.predossier,
            note_type='reminder',
            content=f'Rendez-vous planifié: {appointment.title} le {appointment.scheduled_date}'
        )
    
    @action(detail=False, methods=['get'])
    def upcoming(self, request):
        """Get upcoming appointments"""
        from datetime import date
        appointments = self.get_queryset().filter(
            scheduled_date__gte=date.today(),
            status__in=['scheduled', 'confirmed']
        )[:10]
        serializer = AppointmentSerializer(appointments, many=True)
        return Response(serializer.data)


class AccompanimentRequestViewSet(viewsets.ModelViewSet):
    """Accompaniment Requests API"""
    
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ['status', 'predossier']
    ordering_fields = ['requested_at', 'approved_at']
    ordering = ['-requested_at']
    
    def get_queryset(self):
        return AccompanimentRequest.objects.filter(user=self.request.user)
    
    def get_serializer_class(self):
        if self.action == 'create':
            return AccompanimentRequestCreateSerializer
        return AccompanimentRequestSerializer
    
    def _send_accompaniment_request_email_to_admin(self, accompaniment):
        """Send email notification to admin when an accompaniment request is created."""
        try:
            from settings.models import AppSettings
            from django.core.mail import EmailMultiAlternatives
            from datetime import datetime
            
            app_settings = AppSettings.get_settings()
            admin_email = app_settings.admin_email
            
            if not admin_email:
                logger.info("No admin email configured, skipping notification")
                return
            
            user = accompaniment.user
            predossier = accompaniment.predossier
            current_year = datetime.now().year
            
            # User info
            user_name = f"{user.first_name} {user.last_name}".strip() or user.email
            user_phone = getattr(user, 'phone_number', None) or 'Non renseigné'
            
            # Demarche info
            demarche_title = predossier.demarche.title if predossier.demarche else 'N/A'
            
            # Estimated cost
            estimated_cost = f"{accompaniment.estimated_cost:,.0f} USD" if accompaniment.estimated_cost else "À définir"
            
            # Request date
            request_date = accompaniment.requested_at.strftime('%d/%m/%Y à %H:%M') if accompaniment.requested_at else datetime.now().strftime('%d/%m/%Y à %H:%M')
            
            subject = f"[MIKANDA] Nouvelle demande d'accompagnement - {predossier.reference_number}"
            
            logo_url = "https://admin.mikanda.app/media/icon.png"
            
            # Plain text version
            plain_message = f"""
Nouvelle demande d'accompagnement

Pré-dossier: {predossier.reference_number}
Titre: {predossier.title}
Démarche: {demarche_title}

Client: {user_name}
Email: {user.email}
Téléphone: {user_phone}

Message du client:
{accompaniment.message or 'Aucun message'}

Coût estimé: {estimated_cost}

Date de la demande: {request_date}

---
MIKANDA - Plateforme d'Orientation Administrative RDC
            """
            
            # HTML version
            html_message = f'''
<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{subject}</title>
</head>

<body style="margin:0; padding:0; background-color:#f4f6f9; font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif;">

<div style="max-width:600px; margin:0 auto; padding:40px 20px;">

    <!-- MAIN CARD -->
    <div style="background:#ffffff; border-radius:16px; overflow:hidden; box-shadow:0 4px 20px rgba(0,0,0,0.08);">
        
        <!-- HEADER -->
        <div style="padding:32px 32px 24px; text-align:center; border-bottom:1px solid #eef1f5;">
            <img src="{logo_url}" width="56" height="56" style="display:block; margin:0 auto 14px; border-radius:12px;">
            <h1 style="margin:0; font-size:22px; font-weight:700; letter-spacing:2px; color:#1a1f36;">MIKANDA</h1>
            <p style="margin:6px 0 0; font-size:12px; color:#6b7c93; letter-spacing:0.5px;">Plateforme d'orientation administrative</p>
        </div>
        
        <!-- ALERT BANNER -->
        <div style="background:#E67E22; padding:18px 24px; text-align:center;">
            <span style="font-size:13px; color:#ffffff; font-weight:700; text-transform:uppercase; letter-spacing:2px;">Demande d'accompagnement</span>
        </div>
        
        <!-- CONTENT -->
        <div style="padding:32px;">
            
            <!-- GREETING -->
            <p style="margin:0 0 28px; font-size:15px; color:#1a1f36; line-height:1.7;">
                Bonjour, un utilisateur a soumis une <strong style="color:#E67E22;">demande d'accompagnement</strong>.
            </p>
            
            <!-- PRE-DOSSIER SECTION -->
            <div style="margin-bottom:24px; padding-bottom:24px; border-bottom:2px dotted #e3e8ee;">
                <p style="margin:0 0 4px; font-size:13px; color:#6b7c93;">No Ref Predossier :</p>
                <p style="margin:0 0 16px; font-size:16px; font-weight:600; color:#1a1f36;">{predossier.reference_number}</p>
                
                <p style="margin:0 0 4px; font-size:13px; color:#6b7c93;">Titre :</p>
                <p style="margin:0 0 16px; font-size:15px; color:#2d3748;">{predossier.title}</p>
                
                <p style="margin:0 0 4px; font-size:13px; color:#6b7c93;">Démarche :</p>
                <p style="margin:0 0 16px; font-size:15px; color:#2d3748;">{demarche_title}</p>
                
                <p style="margin:0 0 4px; font-size:13px; color:#6b7c93;">Coût estimé :</p>
                <p style="margin:0; font-size:18px; font-weight:700; color:#27ae60;">{estimated_cost}</p>
            </div>
            
            <!-- USER SECTION -->
            <div style="margin-bottom:24px; padding-bottom:24px; border-bottom:2px dashed #e3e8ee;">
                <p style="margin:0 0 16px; font-size:12px; font-weight:600; color:#6b7c93; text-transform:uppercase; letter-spacing:1px;">Client / Utilisateur</p>
                
                <p style="margin:0 0 4px; font-size:13px; color:#6b7c93;">Nom :</p>
                <p style="margin:0 0 14px; font-size:15px; font-weight:600; color:#1a1f36;">{user_name}</p>
                
                <p style="margin:0 0 4px; font-size:13px; color:#6b7c93;">Email :</p>
                <p style="margin:0 0 14px; font-size:15px; color:#2d3748;"><a href="mailto:{user.email}" style="color:#3581B8; text-decoration:none;">{user.email}</a></p>
                
                <p style="margin:0 0 4px; font-size:13px; color:#6b7c93;">Téléphone :</p>
                <p style="margin:0; font-size:15px; color:#2d3748;">{user_phone}</p>
            </div>
            
            <!-- MESSAGE CONTENT -->
            <div style="margin-bottom:24px;">
                <p style="margin:0 0 16px; font-size:12px; font-weight:600; color:#6b7c93; text-transform:uppercase; letter-spacing:1px;">Message du client</p>
                
                <div style="background:#f8fafc; border-left:4px solid #E67E22; border-radius:0 8px 8px 0; padding:20px;">
                    <p style="margin:0; font-size:15px; color:#2d3748; line-height:1.7; font-style:italic;">"{accompaniment.message or 'Aucun message fourni'}"</p>
                </div>
                
                <p style="margin:16px 0 0; font-size:13px; color:#9ca3af;">{request_date}</p>
            </div>
            
            <!-- ACTION REQUIRED -->
            <div style="background:#FFF3CD; border:1px solid #FFE69C; border-radius:12px; padding:20px; text-align:center;">
                <p style="margin:0 0 8px; font-size:14px; font-weight:600; color:#856404;">Action requise</p>
                <p style="margin:0; font-size:13px; color:#664d03;">Veuillez accepter ou rejeter cette demande d'accompagnement depuis le tableau de bord admin.</p>
            </div>
            
        </div>
        
        <!-- FOOTER -->
        <div style="background:#C2E5FE; padding:24px 32px; text-align:center;">
            <p style="margin:0 0 12px; font-size:13px;">
                <a href="https://www.mikanda.app" style="color:#3581B8; text-decoration:none; font-weight:500;">Site web</a>
                <span style="color:#3581B8; margin:0 10px;">|</span>
                <a href="mailto:contact@mikanda.app" style="color:#3581B8; text-decoration:none; font-weight:500;">Contact</a>
                <span style="color:#3581B8; margin:0 10px;">|</span>
                <a href="https://www.mikanda.app/help" style="color:#3581B8; text-decoration:none; font-weight:500;">Aide</a>
            </p>
            <p style="margin:0; font-size:12px; color:#3581B8;">
                Message automatique - merci de ne pas répondre<br>
                © {current_year} MIKANDA-RDC | MAISON ALTA
            </p>
        </div>
        
    </div>

</div>

</body>
</html>
'''
            
            # Send email
            email = EmailMultiAlternatives(
                subject=subject,
                body=plain_message,
                from_email=django_settings.DEFAULT_FROM_EMAIL,
                to=[admin_email]
            )
            email.attach_alternative(html_message, "text/html")
            email.send(fail_silently=False)
            
            logger.info(f"Accompaniment request notification sent to {admin_email}")
        except Exception as e:
            logger.error(f"Failed to send accompaniment request notification: {e}")
            import traceback
            traceback.print_exc()
    
    def perform_create(self, serializer):
        accompaniment = serializer.save(user=self.request.user)
        
        # Auto-set estimated_cost from demarche's accompaniment_price
        if accompaniment.predossier.demarche.accompaniment_price:
            accompaniment.estimated_cost = accompaniment.predossier.demarche.accompaniment_price
            accompaniment.save()
        
        # Update predossier status to pending (En attente)
        accompaniment.predossier.status = 'pending'
        accompaniment.predossier.save()
        
        # Add note to predossier
        PreDossierNote.objects.create(
            predossier=accompaniment.predossier,
            note_type='progress',
            content='Demande d\'accompagnement créée - En attente de validation'
        )
        
        # Send email notification to admin
        self._send_accompaniment_request_email_to_admin(accompaniment)
    
    @action(detail=True, methods=['post'])
    def approve(self, request, pk=None):
        """Admin: Approve an accompaniment request"""
        accompaniment = self.get_object()
        
        if accompaniment.status != 'pending':
            return Response(
                {'error': 'Cette demande ne peut pas être approuvée'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        accompaniment.status = 'approved'
        accompaniment.approved_at = timezone.now()
        accompaniment.save()
        
        # Update predossier status
        accompaniment.predossier.status = 'in_progress'
        accompaniment.predossier.save()
        
        # Add note
        PreDossierNote.objects.create(
            predossier=accompaniment.predossier,
            note_type='progress',
            content='Demande d\'accompagnement approuvée'
        )
        
        return Response(AccompanimentRequestSerializer(accompaniment).data)
    
    @action(detail=True, methods=['post'])
    def reject(self, request, pk=None):
        """Admin: Reject an accompaniment request"""
        accompaniment = self.get_object()
        
        if accompaniment.status != 'pending':
            return Response(
                {'error': 'Cette demande ne peut pas être rejetée'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        reason = request.data.get('reason', '')
        
        accompaniment.status = 'rejected'
        accompaniment.reason_for_rejection = reason
        accompaniment.save()
        
        # Add note
        PreDossierNote.objects.create(
            predossier=accompaniment.predossier,
            note_type='progress',
            content=f'Demande d\'accompagnement rejetée{": " + reason if reason else ""}'
        )
        
        return Response(AccompanimentRequestSerializer(accompaniment).data)
    
    @action(detail=False, methods=['get'])
    def pending(self, request):
        """Get pending requests"""
        requests = self.get_queryset().filter(status='pending')
        serializer = AccompanimentRequestSerializer(requests, many=True)
        return Response(serializer.data)
    
    @action(detail=False, methods=['get'])
    def active(self, request):
        """Get active/approved requests"""
        requests = self.get_queryset().filter(status__in=['approved', 'in_progress'])
        serializer = AccompanimentRequestSerializer(requests, many=True)
        return Response(serializer.data)


class AccompanimentRequestAdminViewSet(viewsets.ModelViewSet):
    """
    Admin API for managing ALL accompaniment requests.
    Allows viewing requests from all users and approving/rejecting them.
    """
    
    permission_classes = [IsAuthenticated]
    serializer_class = AccompanimentRequestAdminSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['status', 'user']
    search_fields = ['predossier__title', 'predossier__reference_number', 'user__email', 'user__first_name', 'user__last_name']
    ordering_fields = ['requested_at', 'approved_at', 'status']
    ordering = ['-requested_at']
    
    def get_queryset(self):
        """Return ALL accompaniment requests (admin view)"""
        user = self.request.user
        # Check if user is staff/admin
        if user.is_staff or user.is_superuser:
            return AccompanimentRequest.objects.all().select_related('predossier', 'predossier__demarche', 'user')
        # Non-admin users only see their own requests
        return AccompanimentRequest.objects.filter(user=user).select_related('predossier', 'predossier__demarche', 'user')
    
    @action(detail=False, methods=['get'])
    def pending(self, request):
        """Get all pending requests (admin)"""
        requests = self.get_queryset().filter(status='pending')
        serializer = AccompanimentRequestAdminSerializer(requests, many=True)
        return Response(serializer.data)
    
    @action(detail=False, methods=['get'])
    def approved(self, request):
        """Get all approved requests (admin)"""
        requests = self.get_queryset().filter(status='approved')
        serializer = AccompanimentRequestAdminSerializer(requests, many=True)
        return Response(serializer.data)
    
    @action(detail=False, methods=['get'])
    def rejected(self, request):
        """Get all rejected requests (admin)"""
        requests = self.get_queryset().filter(status='rejected')
        serializer = AccompanimentRequestAdminSerializer(requests, many=True)
        return Response(serializer.data)
    
    @action(detail=False, methods=['get'])
    def stats(self, request):
        """Get statistics on accompaniment requests"""
        qs = self.get_queryset()
        return Response({
            'total': qs.count(),
            'pending': qs.filter(status='pending').count(),
            'approved': qs.filter(status='approved').count(),
            'in_progress': qs.filter(status='in_progress').count(),
            'completed': qs.filter(status='completed').count(),
            'rejected': qs.filter(status='rejected').count(),
            'cancelled': qs.filter(status='cancelled').count(),
        })
    
    @action(detail=True, methods=['post'])
    def approve(self, request, pk=None):
        """Admin: Approve an accompaniment request"""
        accompaniment = self.get_object()
        
        if accompaniment.status != 'pending':
            return Response(
                {'error': 'Cette demande ne peut pas être approuvée (statut actuel: {})'.format(accompaniment.get_status_display())},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        accompaniment.status = 'approved'
        accompaniment.approved_at = timezone.now()
        accompaniment.save()
        
        # Update predossier status to in_progress
        accompaniment.predossier.status = 'in_progress'
        accompaniment.predossier.save()
        
        # Add note for tracking
        PreDossierNote.objects.create(
            predossier=accompaniment.predossier,
            note_type='progress',
            content='Demande d\'accompagnement approuvée par l\'administration'
        )
        
        return Response(AccompanimentRequestAdminSerializer(accompaniment).data)
    
    @action(detail=True, methods=['post'])
    def reject(self, request, pk=None):
        """Admin: Reject an accompaniment request"""
        accompaniment = self.get_object()
        
        if accompaniment.status != 'pending':
            return Response(
                {'error': 'Cette demande ne peut pas être rejetée (statut actuel: {})'.format(accompaniment.get_status_display())},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        reason = request.data.get('reason', '')
        
        accompaniment.status = 'rejected'
        accompaniment.reason_for_rejection = reason
        accompaniment.save()
        
        # Revert predossier status
        accompaniment.predossier.status = 'not_started'
        accompaniment.predossier.save()
        
        # Add note for tracking
        PreDossierNote.objects.create(
            predossier=accompaniment.predossier,
            note_type='progress',
            content=f'Demande d\'accompagnement rejetée par l\'administration{": " + reason if reason else ""}'
        )
        
        return Response(AccompanimentRequestAdminSerializer(accompaniment).data)
    
    @action(detail=True, methods=['post'])
    def start_processing(self, request, pk=None):
        """Admin: Start processing an approved request"""
        accompaniment = self.get_object()
        
        if accompaniment.status != 'approved':
            return Response(
                {'error': 'Cette demande doit être approuvée avant de pouvoir être traitée'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        accompaniment.status = 'in_progress'
        accompaniment.save()
        
        # Add note for tracking
        PreDossierNote.objects.create(
            predossier=accompaniment.predossier,
            note_type='progress',
            content='Accompagnement en cours de traitement'
        )
        
        return Response(AccompanimentRequestAdminSerializer(accompaniment).data)
    
    @action(detail=True, methods=['post'])
    def complete(self, request, pk=None):
        """Admin: Mark an accompaniment request as completed"""
        accompaniment = self.get_object()
        
        if accompaniment.status not in ['approved', 'in_progress']:
            return Response(
                {'error': 'Cette demande ne peut pas être complétée'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        accompaniment.status = 'completed'
        accompaniment.completed_at = timezone.now()
        accompaniment.save()
        
        # Update predossier status
        accompaniment.predossier.status = 'completed'
        accompaniment.predossier.completed_at = timezone.now()
        accompaniment.predossier.save()
        
        # Add note for tracking
        PreDossierNote.objects.create(
            predossier=accompaniment.predossier,
            note_type='progress',
            content='Accompagnement terminé avec succès'
        )
        
        return Response(AccompanimentRequestAdminSerializer(accompaniment).data)
