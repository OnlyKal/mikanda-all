import { Link } from 'react-router-dom';
import { FaFacebookF, FaTwitter, FaLinkedinIn, FaInstagram } from 'react-icons/fa';
import { useLanguage } from '@/context';

export default function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="footer-full">
      <div className="footer-grid">
        <div className="footer-col footer-brand-col">
          <Link to="/" className="footer-logo">
            <img src="/Mikanda_menu.png" alt="Mikanda" className="footer-logo-icon" />
            <span>MIKANDA</span>
          </Link>
          <p>{t('footer.description')}</p>
          <div className="footer-socials">
            <a href="#" aria-label="Facebook" title="Facebook"><FaFacebookF /></a>
            <a href="#" aria-label="Twitter" title="Twitter"><FaTwitter /></a>
            <a href="#" aria-label="LinkedIn" title="LinkedIn"><FaLinkedinIn /></a>
            <a href="#" aria-label="Instagram" title="Instagram"><FaInstagram /></a>
          </div>
        </div>
        <div className="footer-col">
          <h4>{t('footer.platform')}</h4>
          <ul>
            <li><Link to="/demarches">{t('nav.demarches')}</Link></li>
            <li><Link to="/documents">{t('nav.documents')}</Link></li>
            <li><Link to="/register">{t('auth.createAccount')}</Link></li>
          </ul>
        </div>
        <div className="footer-col">
          <h4>{t('footer.legal')}</h4>
          <ul>
            <li><Link to="/conditions">{t('footer.terms')}</Link></li>
            <li><Link to="/confidentialite">{t('footer.privacy')}</Link></li>
            <li><Link to="/conditions">{t('footer.legalNotice')}</Link></li>
          </ul>
        </div>
        <div className="footer-col">
          <h4>{t('footer.support')}</h4>
          <ul>
            <li><a href="#faq">FAQ</a></li>
            <li><a href="mailto:support@mikanda.app">support@mikanda.app</a></li>
            <li><a href="tel:+243000000000">+243862020954</a></li>
          </ul>
        </div>
      </div>
      <div className="footer-bottom">
        <p>&copy; {new Date().getFullYear()} MIKANDA — {t('footer.rights')}</p>
      </div>
    </footer>
  );
}
