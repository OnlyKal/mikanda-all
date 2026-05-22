from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('predossiers', '0005_add_payment_tracking'),
    ]

    operations = [
        migrations.AddField(
            model_name='accompanimentrequest',
            name='payment_order_number',
            field=models.CharField(blank=True, max_length=120, verbose_name='Numéro de commande FlexPay'),
        ),
        migrations.AddField(
            model_name='accompanimentrequest',
            name='payment_currency',
            field=models.CharField(blank=True, max_length=3, verbose_name='Devise de paiement'),
        ),
        migrations.AddField(
            model_name='accompanimentrequest',
            name='payment_status',
            field=models.CharField(blank=True, max_length=20, verbose_name='Statut de paiement'),
        ),
    ]
