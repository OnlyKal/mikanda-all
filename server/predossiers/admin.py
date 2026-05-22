import logging
from datetime import datetime
from decimal import Decimal

from django.contrib import admin
from django.utils import timezone
from django.conf import settings as django_settings
from django.core.mail import EmailMultiAlternatives

from .models import PreDossier, PreDossierDocument, PreDossierNote, Appointment, AccompanimentRequest

logger = logging.getLogger(__name__)


def send_invoice_email_to_user(accompaniment):
    """
    Send invoice email to user when accompaniment request is approved.
    Contains detailed invoice with document fees, accompaniment fees, and payment instructions.
    """
    try:
        user = accompaniment.user
        predossier = accompaniment.predossier
        demarche = predossier.demarche
        
        if not user.email:
            logger.warning(f"No email for user {user.id}, skipping invoice")
            return False
        
        current_year = datetime.now().year
        
        # User info
        user_name = f"{user.first_name} {user.last_name}".strip() or user.email
        
        # Demarche info
        demarche_title = demarche.title if demarche else 'N/A'
        
        # Pricing - convert to Decimal for proper addition
        document_fees = Decimal(str(demarche.official_cost or 0)) if demarche else Decimal('0')
        accompaniment_fees = Decimal(str(demarche.accompaniment_price or 0)) if demarche else Decimal('0')
        total_amount = document_fees + accompaniment_fees
        
        # Format amounts
        def format_amount(amount):
            return f"{amount:,.0f} USD" if amount > 0 else "0 USD"
        
        document_fees_str = format_amount(document_fees)
        accompaniment_fees_str = format_amount(accompaniment_fees)
        total_amount_str = format_amount(total_amount)
        
        # Invoice reference
        invoice_ref = f"INV-{predossier.reference_number}"
        invoice_date = datetime.now().strftime('%d/%m/%Y')
        
        subject = f"[MIKANDA] Facture - Accompagnement accepté - {predossier.reference_number}"
        
        logo_url = "https://admin.mikanda.app/media/icon.png"
        
        # Plain text version
        plain_message = f"""
Bonjour {user_name},

Nous avons le plaisir de vous informer que votre demande d'accompagnement a été acceptée !

FACTURE - RÉFÉRENCE: {invoice_ref}
Date: {invoice_date}

PRÉ-DOSSIER
- Référence: {predossier.reference_number}
- Titre: {predossier.title}
- Démarche: {demarche_title}

DÉTAIL DES FRAIS
----------------------------------------------
Frais du document/pré-dossier:     {document_fees_str}
Frais d'accompagnement:            {accompaniment_fees_str}
----------------------------------------------
TOTAL À PAYER:                     {total_amount_str}
----------------------------------------------

INSTRUCTIONS DE PAIEMENT

Pour finaliser votre demande d'accompagnement, veuillez effectuer le paiement via l'une des méthodes suivantes:

1. PAIEMENT MOBILE MONEY
   - M-Pesa: Composez *150*00# et suivez les instructions
   - Orange Money: Composez #144*1# et suivez les instructions
   - Airtel Money: Composez *168*1# et suivez les instructions
   
   Numéro marchand: À confirmer lors du paiement sur la plateforme

2. PAIEMENT BANCAIRE
   - Banque: RAWBANK
   - Compte: MIKANDA SERVICES SARL
   - Numéro: XXXXX-XXXXX-XXXXX
   - Référence: {invoice_ref}

IMPORTANT: Après paiement, cliquez sur le bouton "Faire le paiement" dans votre espace utilisateur pour confirmer votre transaction.

Si vous avez des questions, n'hésitez pas à nous contacter.

Cordialement,
L'équipe MIKANDA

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

<div style="max-width:640px; margin:0 auto; padding:40px 20px;">

    <!-- MAIN CARD -->
    <div style="background:#ffffff; border-radius:16px; overflow:hidden; box-shadow:0 4px 20px rgba(0,0,0,0.08);">
        
        <!-- HEADER -->
        <div style="padding:32px 32px 24px; text-align:center; border-bottom:1px solid #eef1f5;">
            <img src="{logo_url}" width="56" height="56" style="display:block; margin:0 auto 14px; border-radius:12px;">
            <h1 style="margin:0; font-size:22px; font-weight:700; letter-spacing:2px; color:#1a1f36;">MIKANDA</h1>
            <p style="margin:6px 0 0; font-size:12px; color:#6b7c93; letter-spacing:0.5px;">Plateforme d'orientation administrative</p>
        </div>
        
        <!-- SUCCESS BANNER -->
        <div style="background:linear-gradient(135deg, #27ae60 0%, #2ecc71 100%); padding:24px; text-align:center;">
            <span style="font-size:32px;">✓</span>
            <h2 style="margin:12px 0 4px; color:#ffffff; font-size:18px; font-weight:600;">Accompagnement Accepté</h2>
            <p style="margin:0; color:rgba(255,255,255,0.9); font-size:14px;">Votre demande a été approuvée !</p>
        </div>
        
        <!-- CONTENT -->
        <div style="padding:32px;">
            
            <!-- GREETING -->
            <p style="margin:0 0 28px; font-size:15px; color:#1a1f36; line-height:1.7;">
                Bonjour <strong>{user_name}</strong>,<br><br>
                Nous avons le plaisir de vous informer que votre demande d'accompagnement a été <strong style="color:#27ae60;">acceptée</strong>.
                Veuillez trouver ci-dessous votre facture détaillée.
            </p>
            
            <!-- INVOICE HEADER -->
            <div style="background:#f8fafc; border-radius:12px; padding:20px; margin-bottom:24px;">
                <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:16px;">
                    <div>
                        <p style="margin:0 0 4px; font-size:11px; color:#6b7c93; text-transform:uppercase; letter-spacing:1px;">Facture N°</p>
                        <p style="margin:0; font-size:16px; font-weight:700; color:#1a1f36;">{invoice_ref}</p>
                    </div>
                    <div style="text-align:right;">
                        <p style="margin:0 0 4px; font-size:11px; color:#6b7c93; text-transform:uppercase; letter-spacing:1px;">Date</p>
                        <p style="margin:0; font-size:16px; font-weight:600; color:#1a1f36;">{invoice_date}</p>
                    </div>
                </div>
            </div>
            
            <!-- PRE-DOSSIER INFO -->
            <div style="margin-bottom:24px; padding-bottom:20px; border-bottom:1px dashed #e3e8ee;">
                <p style="margin:0 0 12px; font-size:11px; font-weight:600; color:#6b7c93; text-transform:uppercase; letter-spacing:1px;">Pré-dossier concerné</p>
                <p style="margin:0 0 4px; font-size:15px; font-weight:600; color:#1a1f36;">{predossier.title}</p>
                <p style="margin:0 0 4px; font-size:14px; color:#4a5568;">Réf: {predossier.reference_number}</p>
                <p style="margin:0; font-size:14px; color:#4a5568;">Démarche: {demarche_title}</p>
            </div>
            
            <!-- INVOICE DETAILS -->
            <div style="margin-bottom:24px;">
                <p style="margin:0 0 16px; font-size:11px; font-weight:600; color:#6b7c93; text-transform:uppercase; letter-spacing:1px;">Détail des frais</p>
                
                <!-- Invoice Table -->
                <table style="width:100%; border-collapse:collapse; font-size:14px;">
                    <tr style="background:#f8fafc;">
                        <td style="padding:12px 16px; border:1px solid #e3e8ee; color:#4a5568;">Frais du document / pré-dossier</td>
                        <td style="padding:12px 16px; border:1px solid #e3e8ee; text-align:right; font-weight:600; color:#1a1f36;">{document_fees_str}</td>
                    </tr>
                    <tr>
                        <td style="padding:12px 16px; border:1px solid #e3e8ee; color:#4a5568;">Frais d'accompagnement</td>
                        <td style="padding:12px 16px; border:1px solid #e3e8ee; text-align:right; font-weight:600; color:#1a1f36;">{accompaniment_fees_str}</td>
                    </tr>
                    <tr style="background:linear-gradient(135deg, #374f71 0%, #4a6a94 100%);">
                        <td style="padding:16px; border:none; color:#ffffff; font-weight:700; font-size:15px;">TOTAL À PAYER</td>
                        <td style="padding:16px; border:none; text-align:right; color:#ffffff; font-weight:700; font-size:18px;">{total_amount_str}</td>
                    </tr>
                </table>
            </div>
            
           
            
            <!-- CTA BUTTON -->
            <div style="text-align:center; margin-bottom:24px;">
                <a href="https://www.mikanda.app/predossiers" 
                   style="display:inline-block; background:linear-gradient(135deg, #374f71 0%, #4a6a94 100%); 
                          color:#ffffff; text-decoration:none; padding:16px 32px; border-radius:8px; 
                          font-weight:600; font-size:15px;">
                    Accéder à mon espace
                </a>
            </div>
            
            <!-- HELP -->
            <div style="text-align:center; padding:16px; background:#f8fafc; border-radius:8px;">
                <p style="margin:0; font-size:13px; color:#6b7c93;">
                    Des questions ? Contactez-nous à 
                    <a href="mailto:support@mikanda.app" style="color:#374f71; font-weight:500;">support@mikanda.app</a>
                </p>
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
                Document généré automatiquement - conservez-le pour vos archives<br>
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
            to=[user.email]
        )
        email.attach_alternative(html_message, "text/html")
        email.send(fail_silently=False)
        
        logger.info(f"Invoice email sent to {user.email} for accompaniment {accompaniment.id}")
        return True
        
    except Exception as e:
        logger.error(f"Failed to send invoice email: {e}")
        import traceback
        traceback.print_exc()
        return False


def send_rejection_email_to_user(accompaniment, reason=''):
    """
    Send rejection notification email to user when accompaniment request is rejected.
    Informs the user that they can continue managing their pre-dossier without accompaniment.
    """
    try:
        user = accompaniment.user
        predossier = accompaniment.predossier
        demarche = predossier.demarche
        
        if not user.email:
            logger.warning(f"No email for user {user.id}, skipping rejection notification")
            return False
        
        current_year = datetime.now().year
        
        # User info
        user_name = f"{user.first_name} {user.last_name}".strip() or user.email
        
        # Demarche info
        demarche_title = demarche.title if demarche else 'N/A'
        
        # Rejection date
        rejection_date = datetime.now().strftime('%d/%m/%Y')
        
        # Reason
        rejection_reason = reason if reason else "Après examen de votre demande, nous ne sommes pas en mesure de vous accompagner sur cette démarche."
        
        subject = f"[MIKANDA] Demande d'accompagnement - {predossier.reference_number}"
        
        logo_url = "https://admin.mikanda.app/media/icon.png"
        
        # Plain text version
        plain_message = f"""
Bonjour {user_name},

Nous avons examiné votre demande d'accompagnement pour le pré-dossier suivant :

PRÉ-DOSSIER
- Référence: {predossier.reference_number}
- Titre: {predossier.title}
- Démarche: {demarche_title}

DÉCISION: Demande non retenue

{rejection_reason}

VOTRE PRÉ-DOSSIER RESTE ACCESSIBLE

Bonne nouvelle : votre pré-dossier reste entièrement accessible. Vous pouvez continuer à le gérer et à effectuer votre démarche administrative de manière autonome.

Vous avez toujours accès à :
- Tous vos documents
- L'historique de vos notes
- Les informations de la démarche

Si vous avez des questions ou souhaitez soumettre une nouvelle demande d'accompagnement à l'avenir, n'hésitez pas à nous contacter.

Cordialement,
L'équipe MIKANDA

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
        
        <!-- STATUS BANNER -->
        <div style="background:#f8d7da; padding:20px; text-align:center; border-bottom:1px solid #f5c6cb;">
            <p style="margin:0; font-size:14px; font-weight:600; color:#721c24;">Demande d'accompagnement non retenue</p>
        </div>
        
        <!-- CONTENT -->
        <div style="padding:32px;">
            
            <!-- GREETING -->
            <p style="margin:0 0 24px; font-size:15px; color:#1a1f36; line-height:1.7;">
                Bonjour <strong>{user_name}</strong>,<br><br>
                Nous avons examiné votre demande d'accompagnement et nous vous informons qu'elle n'a pas pu être retenue.
            </p>
            
            <!-- PRE-DOSSIER INFO -->
            <div style="background:#f8fafc; border-radius:12px; padding:20px; margin-bottom:24px;">
                <p style="margin:0 0 12px; font-size:11px; font-weight:600; color:#6b7c93; text-transform:uppercase; letter-spacing:1px;">Pré-dossier concerné</p>
                <p style="margin:0 0 4px; font-size:15px; font-weight:600; color:#1a1f36;">{predossier.title}</p>
                <p style="margin:0 0 4px; font-size:14px; color:#4a5568;">Réf: {predossier.reference_number}</p>
                <p style="margin:0; font-size:14px; color:#4a5568;">Démarche: {demarche_title}</p>
            </div>
            
            <!-- REASON -->
            <div style="background:#fff3cd; border:1px solid #ffeeba; border-radius:12px; padding:20px; margin-bottom:24px;">
                <p style="margin:0 0 8px; font-size:12px; font-weight:600; color:#856404; text-transform:uppercase; letter-spacing:1px;">Motif</p>
                <p style="margin:0; font-size:14px; color:#856404; line-height:1.6;">{rejection_reason}</p>
            </div>
            
            <!-- GOOD NEWS -->
            <div style="background:#d4edda; border:1px solid #c3e6cb; border-radius:12px; padding:20px; margin-bottom:24px;">
                <p style="margin:0 0 12px; font-size:14px; font-weight:700; color:#155724;">
                    <span style="margin-right:8px;">✓</span> Votre pré-dossier reste accessible
                </p>
                <p style="margin:0 0 12px; font-size:13px; color:#155724; line-height:1.6;">
                    Vous pouvez continuer à gérer votre démarche administrative de manière autonome. Tous vos documents et notes sont conservés.
                </p>
                <p style="margin:0; font-size:13px; color:#155724;">
                    Vous avez accès à :<br>
                    • Tous vos documents<br>
                    • L'historique de vos notes<br>
                    • Les informations complètes de la démarche
                </p>
            </div>
            
            <!-- CTA BUTTON -->
            <div style="text-align:center; margin-bottom:24px;">
                <a href="https://www.mikanda.app/predossiers" 
                   style="display:inline-block; background:linear-gradient(135deg, #374f71 0%, #4a6a94 100%); 
                          color:#ffffff; text-decoration:none; padding:16px 32px; border-radius:8px; 
                          font-weight:600; font-size:15px;">
                    Accéder à mon pré-dossier
                </a>
            </div>
            
            <!-- CONTACT -->
            <div style="text-align:center; padding:16px; background:#f8fafc; border-radius:8px;">
                <p style="margin:0; font-size:13px; color:#6b7c93;">
                    Des questions ? Contactez-nous à 
                    <a href="mailto:support@mikanda.app" style="color:#374f71; font-weight:500;">support@mikanda.app</a>
                </p>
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
                Message automatique<br>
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
            to=[user.email]
        )
        email.attach_alternative(html_message, "text/html")
        email.send(fail_silently=False)
        
        logger.info(f"Rejection email sent to {user.email} for accompaniment {accompaniment.id}")
        return True
        
    except Exception as e:
        logger.error(f"Failed to send rejection email: {e}")
        import traceback
        traceback.print_exc()
        return False


def send_receipt_email_to_user(accompaniment):
    """
    Send receipt email to user after payment is confirmed.
    Contains payment confirmation details and next steps.
    """
    try:
        user = accompaniment.user
        predossier = accompaniment.predossier
        demarche = predossier.demarche
        
        if not user.email:
            logger.warning(f"No email for user {user.id}, skipping receipt")
            return False
        
        current_year = datetime.now().year
        
        # User info
        user_name = f"{user.first_name} {user.last_name}".strip() or user.email
        
        # Demarche info
        demarche_title = demarche.title if demarche else 'N/A'
        
        # Payment info
        payment_ref = accompaniment.payment_reference or 'N/A'
        payment_amount = f"{accompaniment.payment_amount:,.0f} USD" if accompaniment.payment_amount else "N/A"
        payment_phone = accompaniment.payment_phone or 'N/A'
        payment_date = accompaniment.paid_at.strftime('%d/%m/%Y à %H:%M') if accompaniment.paid_at else datetime.now().strftime('%d/%m/%Y à %H:%M')
        
        # Receipt reference
        receipt_ref = f"REC-{payment_ref.replace('PAY-', '')}" if payment_ref.startswith('PAY-') else f"REC-{payment_ref}"
        
        subject = f"[MIKANDA] Reçu de paiement - {predossier.reference_number}"
        
        logo_url = "https://admin.mikanda.app/media/icon.png"
        
        # Plain text version
        plain_message = f"""
Bonjour {user_name},

Nous confirmons la réception de votre paiement. Voici votre reçu officiel.

REÇU DE PAIEMENT - RÉFÉRENCE: {receipt_ref}
Date: {payment_date}

PRÉ-DOSSIER
- Référence: {predossier.reference_number}
- Titre: {predossier.title}
- Démarche: {demarche_title}

DÉTAIL DU PAIEMENT
----------------------------------------------
Référence de paiement:    {payment_ref}
Montant payé:             {payment_amount}
Numéro de téléphone:      {payment_phone}
Date du paiement:         {payment_date}
----------------------------------------------

PROCHAINES ÉTAPES

Votre accompagnement démarre maintenant ! L'équipe MIKANDA prend en charge votre dossier.

Nous vous contacterons prochainement pour :
1. Vérifier et valider vos documents
2. Vous guider dans les démarches à effectuer
3. Vous accompagner jusqu'à l'obtention de votre document

Conservez ce reçu pour vos archives.

Si vous avez des questions, n'hésitez pas à nous contacter.

Cordialement,
L'équipe MIKANDA

---
MIKANDA - Plateforme d'Orientation Administrative RDC
        """
        
        # HTML version - Clean design matching notification emails (no gradients, no big emojis)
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
    <div style="background:#ffffff; overflow:hidden;">
        
        <!-- HEADER -->
        <div style="padding:32px 32px 24px; text-align:center; border-bottom:1px solid #eef1f5;">
            <img src="{logo_url}" width="56" height="56" style="display:block; margin:0 auto 14px;">
            <h1 style="margin:0; font-size:22px; font-weight:700; letter-spacing:2px; color:#1a1f36;">MIKANDA</h1>
            <p style="margin:6px 0 0; font-size:12px; color:#6b7c93; letter-spacing:0.5px;">Plateforme d'orientation administrative</p>
        </div>
        
        <!-- CONTENT -->
        <div style="padding:32px;">
            
            <!-- GREETING -->
            <p style="margin:0 0 28px; font-size:15px; color:#1a1f36; line-height:1.7;">
                Bonjour <strong>{user_name}</strong>,<br><br>
                Nous confirmons la reception de votre paiement. Voici votre <strong style="color:#27ae60;">recu officiel</strong>.
            </p>
            
            <!-- RECEIPT HEADER -->
            <div style="background:#374f71; padding:24px; margin-bottom:24px; color:#ffffff;">
                <table style="width:100%;">
                    <tr>
                        <td style="padding:0;">
                            <p style="margin:0 0 4px; font-size:11px; color:#c0c8d4; text-transform:uppercase; letter-spacing:1px;">Recu No</p>
                            <p style="margin:0; font-size:14px; font-weight:700; color:#ffffff;">{receipt_ref}</p>
                        </td>
                        <td style="padding:0; text-align:right;">
                            <p style="margin:0 0 4px; font-size:11px; color:#c0c8d4; text-transform:uppercase; letter-spacing:1px;">Date</p>
                            <p style="margin:0; font-size:14px; font-weight:600; color:#ffffff;">{payment_date}</p>
                        </td>
                    </tr>
                </table>
            </div>
            
            <!-- PRE-DOSSIER SECTION -->
            <div style="margin-bottom:24px; padding-bottom:24px; border-bottom:2px dotted #e3e8ee;">
                <p style="margin:0 0 12px; font-size:12px; font-weight:600; color:#6b7c93; text-transform:uppercase; letter-spacing:1px;">Pre-dossier concerne</p>
                
                <p style="margin:0 0 4px; font-size:13px; color:#6b7c93;">Titre :</p>
                <p style="margin:0 0 14px; font-size:15px; font-weight:600; color:#1a1f36;">{predossier.title}</p>
                
                <p style="margin:0 0 4px; font-size:13px; color:#6b7c93;">Reference :</p>
                <p style="margin:0 0 14px; font-size:15px; color:#2d3748;">{predossier.reference_number}</p>
                
                <p style="margin:0 0 4px; font-size:13px; color:#6b7c93;">Demarche :</p>
                <p style="margin:0; font-size:15px; color:#2d3748;">{demarche_title}</p>
            </div>
            
            <!-- PAYMENT DETAILS -->
            <div style="margin-bottom:24px; padding-bottom:24px; border-bottom:2px dashed #e3e8ee;">
                <p style="margin:0 0 16px; font-size:12px; font-weight:600; color:#6b7c93; text-transform:uppercase; letter-spacing:1px;">Detail du paiement</p>
                
                <table style="width:100%; border-collapse:collapse; font-size:14px;">
                    <tr style="background:#f8fafc;">
                        <td style="padding:12px 16px; border:1px solid #e3e8ee; color:#4a5568;">Reference de paiement</td>
                        <td style="padding:12px 16px; border:1px solid #e3e8ee; text-align:right; font-weight:600; color:#1a1f36;">{payment_ref}</td>
                    </tr>
                    <tr>
                        <td style="padding:12px 16px; border:1px solid #e3e8ee; color:#4a5568;">Telephone</td>
                        <td style="padding:12px 16px; border:1px solid #e3e8ee; text-align:right; font-weight:600; color:#1a1f36;">{payment_phone}</td>
                    </tr>
                    <tr>
                        <td style="padding:12px 16px; border:1px solid #e3e8ee; color:#4a5568;">Date du paiement</td>
                        <td style="padding:12px 16px; border:1px solid #e3e8ee; text-align:right; font-weight:600; color:#1a1f36;">{payment_date}</td>
                    </tr>
                    <tr style="background:#27ae60;">
                        <td style="padding:16px; color:#ffffff; font-weight:700; font-size:15px;">MONTANT PAYE</td>
                        <td style="padding:16px; text-align:right; color:#ffffff; font-weight:700; font-size:20px;">{payment_amount}</td>
                    </tr>
                </table>
            </div>
            
            <!-- NEXT STEPS -->
            <div style="margin-bottom:24px;">
                <p style="margin:0 0 16px; font-size:12px; font-weight:600; color:#6b7c93; text-transform:uppercase; letter-spacing:1px;">Prochaines etapes</p>
                
                <div style="background:#f8fafc; border-left:4px solid #27ae60; padding:20px;">
                    <p style="margin:0 0 12px; font-size:14px; color:#2d3748; line-height:1.6;">
                        L'equipe MIKANDA prend maintenant en charge votre dossier. Nous vous contacterons pour :
                    </p>
                    <p style="margin:0; font-size:14px; color:#2d3748; line-height:1.8;">
                        1. Verifier et valider vos documents<br>
                        2. Vous guider dans les demarches a effectuer<br>
                        3. Vous accompagner jusqu'a l'obtention de votre document
                    </p>
                </div>
            </div>
            
            <!-- CTA BUTTON -->
            <div style="text-align:center; margin-bottom:24px;">
                <a href="https://www.mikanda.app/predossiers" 
                   style="display:inline-block; background:#374f71; 
                          color:#ffffff; text-decoration:none; padding:16px 32px; 
                          font-weight:600; font-size:15px;">
                    Suivre mon dossier
                </a>
            </div>
            
            <!-- ARCHIVE NOTE -->
            <div style="text-align:center; padding:16px; background:#fff8e6; border:1px solid #ffe69c;">
                <p style="margin:0; font-size:13px; color:#856404;">
                    <strong>Important :</strong> Conservez ce recu pour vos archives.
                </p>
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
                Message automatique - merci de ne pas repondre<br>
                &copy; {current_year} MIKANDA-RDC | MAISON ALTA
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
            to=[user.email]
        )
        email.attach_alternative(html_message, "text/html")
        email.send(fail_silently=False)
        
        logger.info(f"Receipt email sent to {user.email} for accompaniment {accompaniment.id}")
        return True
        
    except Exception as e:
        logger.error(f"Failed to send receipt email: {e}")
        import traceback
        traceback.print_exc()
        return False


class PreDossierDocumentInline(admin.TabularInline):
    model = PreDossierDocument
    extra = 0


class PreDossierNoteInline(admin.TabularInline):
    model = PreDossierNote
    extra = 0


@admin.register(PreDossier)
class PreDossierAdmin(admin.ModelAdmin):
    list_display = ['title', 'user', 'demarche', 'status', 'created_at']
    list_filter = ['status']
    search_fields = ['title', 'reference_number']
    inlines = [PreDossierDocumentInline, PreDossierNoteInline]


@admin.register(Appointment)
class AppointmentAdmin(admin.ModelAdmin):
    list_display = ['title', 'predossier', 'scheduled_date', 'scheduled_time', 'status']
    list_filter = ['status']
    search_fields = ['title']


@admin.register(AccompanimentRequest)
class AccompanimentRequestAdmin(admin.ModelAdmin):
    list_display = ['predossier', 'user', 'status', 'payment_amount', 'payment_reference', 'paid_at', 'requested_at', 'approved_at']
    list_filter = ['status', 'requested_at', 'paid_at']
    search_fields = ['predossier__title', 'user__email', 'predossier__reference_number', 'payment_reference']
    readonly_fields = ['requested_at', 'updated_at', 'approved_at', 'completed_at', 'payment_phone', 'payment_amount', 'payment_reference', 'paid_at']
    fieldsets = (
        ('Informations générales', {
            'fields': ('predossier', 'user', 'status', 'message', 'estimated_cost', 'reason_for_rejection')
        }),
        ('Paiement', {
            'fields': ('payment_phone', 'payment_amount', 'payment_reference', 'paid_at'),
            'classes': ('collapse',),
        }),
        ('Dates', {
            'fields': ('requested_at', 'approved_at', 'completed_at', 'updated_at'),
            'classes': ('collapse',),
        }),
    )
    actions = ['approve_requests', 'reject_requests', 'mark_completed']
    
    @admin.action(description='Marquer comme terminé')
    def mark_completed(self, request, queryset):
        """Mark accompaniment requests as completed."""
        count = 0
        for accompaniment in queryset.filter(status='in_progress'):
            accompaniment.status = 'completed'
            accompaniment.completed_at = timezone.now()
            accompaniment.save()
            
            # Update predossier status
            accompaniment.predossier.status = 'completed'
            accompaniment.predossier.completed_at = timezone.now()
            accompaniment.predossier.save()
            
            # Add note to timeline
            PreDossierNote.objects.create(
                predossier=accompaniment.predossier,
                note_type='accompaniment',
                content='Accompagnement terminé avec succès - Dossier clôturé',
                created_by_admin=True
            )
            count += 1
        
        self.message_user(request, f'{count} accompagnement(s) marqué(s) comme terminé(s).')
    
    @admin.action(description='Approuver les demandes sélectionnées (envoi facture)')
    def approve_requests(self, request, queryset):
        """
        Approve selected accompaniment requests:
        1. Set accompaniment status to 'awaiting_payment'
        2. Set predossier status to 'awaiting_payment'
        3. Send invoice email to user with payment instructions
        """
        count = 0
        errors = 0
        
        for accompaniment in queryset.filter(status='pending'):
            # Update accompaniment request status
            accompaniment.status = 'awaiting_payment'
            accompaniment.approved_at = timezone.now()
            accompaniment.save()
            
            # Update predossier status to awaiting_payment
            accompaniment.predossier.status = 'awaiting_payment'
            accompaniment.predossier.save()
            
            # Add note to timeline (admin action)
            PreDossierNote.objects.create(
                predossier=accompaniment.predossier,
                note_type='admin',
                content='Demande d\'accompagnement approuvée - Facture envoyée - En attente de paiement',
                created_by_admin=True
            )
            
            # Send invoice email to user
            if send_invoice_email_to_user(accompaniment):
                count += 1
            else:
                errors += 1
                count += 1  # Still count as approved even if email failed
        
        if errors > 0:
            self.message_user(
                request, 
                f'{count} demande(s) approuvée(s). {errors} email(s) non envoyé(s) - vérifiez les logs.',
                level='warning'
            )
        else:
            self.message_user(request, f'{count} demande(s) approuvée(s) avec succès. Factures envoyées.')
    
    @admin.action(description='Rejeter les demandes sélectionnées')
    def reject_requests(self, request, queryset):
        """
        Reject selected accompaniment requests:
        - Set accompaniment status to 'rejected'
        - Keep predossier active and accessible (reset to previous usable status)
        - Send rejection email to user
        - User can continue managing their predossier without accompaniment
        """
        count = 0
        errors = 0
        
        for accompaniment in queryset.filter(status='pending'):
            # Update accompaniment status to rejected
            accompaniment.status = 'rejected'
            accompaniment.reason_for_rejection = 'Rejetée par l\'administrateur'
            accompaniment.save()
            
            # Keep predossier active - reset to 'in_progress' so user can continue
            # The predossier remains accessible, just without accompaniment support
            accompaniment.predossier.status = 'in_progress'
            accompaniment.predossier.save()
            
            # Add note to timeline (admin action)
            PreDossierNote.objects.create(
                predossier=accompaniment.predossier,
                note_type='admin',
                content='Demande d\'accompagnement rejetée - Le pré-dossier reste accessible sans accompagnement',
                created_by_admin=True
            )
            
            # Send rejection email to user
            if send_rejection_email_to_user(accompaniment, accompaniment.reason_for_rejection):
                count += 1
            else:
                errors += 1
                count += 1  # Still count as rejected even if email failed
        
        if errors > 0:
            self.message_user(
                request, 
                f'{count} demande(s) rejetée(s). {errors} email(s) non envoyé(s) - vérifiez les logs.',
                level='warning'
            )
        else:
            self.message_user(request, f'{count} demande(s) rejetée(s). Notifications envoyées. Les pré-dossiers restent accessibles.')
    
    def save_model(self, request, obj, form, change):
        """
        Override save_model to automatically send emails when status changes.
        This handles individual edits via the admin form (not bulk actions).
        """
        logger.info(f"save_model called - change={change}, obj.pk={obj.pk}")
        
        if change:  # Only for existing objects (not new ones)
            # Get the old status from the database
            try:
                old_obj = AccompanimentRequest.objects.get(pk=obj.pk)
                old_status = old_obj.status
                logger.info(f"Old status: {old_status}, New status: {obj.status}")
            except AccompanimentRequest.DoesNotExist:
                old_status = None
                logger.warning(f"Could not find old object with pk={obj.pk}")
            
            new_status = obj.status
            
            # Check if status changed
            if old_status and old_status != new_status:
                logger.info(f"Status changed from {old_status} to {new_status}")
                
                # Status changed to awaiting_payment (approved)
                if new_status == 'awaiting_payment' and old_status == 'pending':
                    logger.info("Processing approval (pending -> awaiting_payment)")
                    obj.approved_at = timezone.now()
                    
                    # Update predossier status
                    obj.predossier.status = 'awaiting_payment'
                    obj.predossier.save()
                    
                    # Add note to timeline
                    PreDossierNote.objects.create(
                        predossier=obj.predossier,
                        note_type='admin',
                        content='Demande d\'accompagnement approuvée - Facture envoyée - En attente de paiement',
                        created_by_admin=True
                    )
                    
                    # Send invoice email
                    super().save_model(request, obj, form, change)  # Save first
                    logger.info(f"Sending invoice to {obj.user.email}")
                    if send_invoice_email_to_user(obj):
                        self.message_user(request, f'Demande approuvée. Facture envoyée à {obj.user.email}.')
                        logger.info("Invoice email sent successfully")
                    else:
                        self.message_user(request, f'Demande approuvée mais l\'email n\'a pas pu être envoyé.', level='warning')
                        logger.error("Failed to send invoice email")
                    return
                
                # Status changed to rejected
                elif new_status == 'rejected' and old_status == 'pending':
                    logger.info("Processing rejection (pending -> rejected)")
                    # Update predossier status to in_progress
                    obj.predossier.status = 'in_progress'
                    obj.predossier.save()
                    
                    # Add note to timeline
                    PreDossierNote.objects.create(
                        predossier=obj.predossier,
                        note_type='admin',
                        content='Demande d\'accompagnement rejetée - Le pré-dossier reste accessible sans accompagnement',
                        created_by_admin=True
                    )
                    
                    # Send rejection email
                    super().save_model(request, obj, form, change)  # Save first
                    logger.info(f"Sending rejection notification to {obj.user.email}")
                    if send_rejection_email_to_user(obj, obj.reason_for_rejection):
                        self.message_user(request, f'Demande rejetée. Notification envoyée à {obj.user.email}.')
                        logger.info("Rejection email sent successfully")
                    else:
                        self.message_user(request, f'Demande rejetée mais l\'email n\'a pas pu être envoyé.', level='warning')
                        logger.error("Failed to send rejection email")
                    return
                
                # Status changed to approved (from awaiting_payment - payment confirmed)
                elif new_status == 'approved' and old_status == 'awaiting_payment':
                    logger.info("Processing payment confirmation (awaiting_payment -> approved)")
                    # Update predossier status to in_progress (accompaniment starts)
                    obj.predossier.status = 'in_progress'
                    obj.predossier.save()
                    
                    # Add note to timeline
                    PreDossierNote.objects.create(
                        predossier=obj.predossier,
                        note_type='payment',
                        content='Paiement confirmé - Accompagnement en cours',
                        created_by_admin=True
                    )
        
        # Default save
        super().save_model(request, obj, form, change)
