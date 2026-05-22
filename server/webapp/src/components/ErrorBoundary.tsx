import { Component, type ReactNode, type ErrorInfo } from 'react';
import { FiAlertTriangle } from 'react-icons/fi';
import { LanguageContext } from '@/context';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  static contextType = LanguageContext;
  declare context: React.ContextType<typeof LanguageContext>;

  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[ErrorBoundary]', error, info.componentStack);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    const t = this.context?.t;

    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;

      return (
        <div className="error-boundary">
          <div className="error-boundary-content">
            <span className="error-boundary-icon"><FiAlertTriangle /></span>
            <h2>{t ? t('errorBoundary.title') : 'Une erreur inattendue est survenue'}</h2>
            <p>{t ? t('errorBoundary.description') : 'L\'application a rencontré un problème. Veuillez réessayer.'}</p>
            <div className="error-boundary-actions">
              <button className="btn btn-primary" onClick={this.handleReset}>
                {t ? t('errorBoundary.retry') : 'Réessayer'}
              </button>
              <button className="btn btn-secondary" onClick={() => window.location.href = '/'}>
                {t ? t('errorBoundary.backHome') : 'Retour à l\'accueil'}
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
