from django.apps import AppConfig
import logging

logger = logging.getLogger(__name__)


class SettingsConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'settings'
    label = 'app_settings'
    verbose_name = 'Paramètres'

    def ready(self):
        """Initialize PDF search engine when Django starts."""
        try:
            from .pdf_search import get_pdf_search_engine
            logger.info("Pre-initializing PDF Search Engine...")
            engine = get_pdf_search_engine()
            if engine.initialized:
                logger.info(f"✓ PDF Search Engine ready with {len(engine.documents)} documents")
            else:
                logger.warning("PDF Search Engine failed to initialize")
        except Exception as e:
            logger.error(f"Error initializing PDF Search Engine: {str(e)}")
