import { Link } from 'react-router-dom';
import {
  HiOutlineInformationCircle,
  HiOutlineLockClosed,
  HiOutlineMail,
  HiOutlinePhone,
  HiOutlineHome,
  HiOutlineDocumentText,
  HiOutlineGlobe,
  HiOutlineServer,
} from 'react-icons/hi';
import { FiArrowRight, FiCheck } from 'react-icons/fi';

export default function LegalMentionsPage() {
  const lastUpdated = 'Dernière mise à jour : 29 mars 2026';

  return (
    <div className="page legal-page">
      {/* ═══════ HEADER ═══════ */}
      <div className="legal-header">
        <div className="legal-header-decor">
          <HiOutlineInformationCircle className="legal-float-doc legal-float-1" />
          <HiOutlineDocumentText className="legal-float-doc legal-float-2" />
          <HiOutlineGlobe className="legal-float-doc legal-float-3" />
          <HiOutlineServer className="legal-float-doc legal-float-4" />
          <HiOutlineLockClosed className="legal-float-doc legal-float-5" />
          <HiOutlineHome className="legal-float-doc legal-float-6" />
        </div>
        <h1>
          <HiOutlineInformationCircle /> Mentions Légales
        </h1>
        <p className="legal-updated">{lastUpdated}</p>
      </div>

      {/* ═══════ CONTENT ═══════ */}
      <div className="legal-content">
        {/* Section 1: Éditeur */}
        <section className="legal-section">
          <h2>
            <HiOutlineGlobe /> 1. Éditeur du site
          </h2>
          <p>Le site MIKANDA est édité par :</p>
          <div className="legal-contact">
            <p>
              <strong>Mikanda SARL</strong>
            </p>
            <p>Siège social : Kinshasa, République Démocratique du Congo</p>
            <p>
              <FiCheck /> Numéro d'identité : [À compléter]
            </p>
            <p>
              <HiOutlineMail />{' '}
              <a href="mailto:support@mikanda.app">support@mikanda.app</a>
            </p>
            <p>
              <HiOutlinePhone /> +243862020954
            </p>
          </div>
        </section>

        {/* Section 2: Directeur de publication */}
        <section className="legal-section">
          <h2>
            <HiOutlineDocumentText /> 2. Directeur de publication
          </h2>
          <p>
            <strong>Directeur de publication :</strong> [Nom du directeur]
          </p>
          <p>
            Responsable de la publication et disponible à l'adresse email :{' '}
            <a
              href="mailto:directeur@mikanda.app"
              style={{ color: 'var(--color-accent)', fontWeight: 500 }}
            >
              directeur@mikanda.app
            </a>
          </p>
        </section>

        {/* Section 3: Hébergement */}
        <section className="legal-section">
          <h2>
            <HiOutlineServer /> 3. Hébergement
          </h2>
          <p>Le site MIKANDA est hébergé auprès de :</p>
          <div className="legal-contact">
            <p>
              <strong>Fournisseur d'hébergement</strong>
            </p>
            <p>Adresse : [Adresse du serveur]</p>
            <p>
              <HiOutlineMail />{' '}
              <a href="mailto:support@hosting.com">support@hosting.com</a>
            </p>
          </div>
        </section>

        {/* Section 4: Propriété intellectuelle */}
        <section className="legal-section">
          <h2>
            <HiOutlineLockClosed /> 4. Propriété intellectuelle & Droits d'auteur
          </h2>
          <p>
            L'ensemble du contenu du site MIKANDA (textes, graphiques, logos,
            images, vidéos, icônes, sons, mises en page) est la propriété
            intellectuelle exclusive de Mikanda SARL ou de ses partenaires.
          </p>
          <ul>
            <li>
              <strong>Contenu éditorial :</strong> Tous les contenus rédigés sont
              protégés par le droit d'auteur.
            </li>
            <li>
              <strong>Code source :</strong> Le code de la plateforme est protégé
              et propriétaire à Mikanda SARL.
            </li>
            <li>
              <strong>Marques :</strong> Le logo Mikanda et toute marque associée
              sont déposés et protégés.
            </li>
            <li>
              <strong>Informations administratives :</strong> Les données
              administratives publiées demeurent la propriété des administrations
              publiques de la RDC.
            </li>
          </ul>
          <div className="legal-highlight">
            <span className="legal-highlight-icon">
              <FiArrowRight />
            </span>
            <p>
              Toute reproduction, représentation ou modification du contenu sans
              autorisation écrite est strictement interdite.
            </p>
          </div>
        </section>

        {/* Section 5: Conditions d'utilisation */}
        <section className="legal-section">
          <h2>
            <FiCheck /> 5. Conditions générales d'utilisation
          </h2>
          <p>
            L'accès à ce site est soumis aux conditions générales d'utilisation
            disponibles à l'adresse :
          </p>
          <Link
            to="/conditions"
            style={{
              color: 'var(--color-accent)',
              fontWeight: 500,
              textDecoration: 'none',
            }}
          >
            &rarr; Consulter les CGU
          </Link>
        </section>

        {/* Section 6: Politique de confidentialité */}
        <section className="legal-section">
          <h2>
            <HiOutlineLockClosed /> 6. Politique de confidentialité
          </h2>
          <p>
            La protection de vos données personnelles est une priorité. Consultez
            notre politique de confidentialité pour en savoir plus :
          </p>
          <Link
            to="/confidentialite"
            style={{
              color: 'var(--color-accent)',
              fontWeight: 500,
              textDecoration: 'none',
            }}
          >
            &rarr; Lire la politique de confidentialité
          </Link>
        </section>

        {/* Section 7: Responsabilité */}
        <section className="legal-section">
          <h2>
            <HiOutlineInformationCircle /> 7. Limitation de responsabilité
          </h2>
          <p>
            MIKANDA met tout en œuvre pour assurer la disponibilité et le bon
            fonctionnement du site. Cependant, Mikanda SARL ne peut être tenue
            responsable des:
          </p>
          <ul>
            <li>Interruptions ou dysfonctionnements temporaires du service</li>
            <li>Erreurs ou omissions dans le contenu</li>
            <li>Préjudices éventuels causés par des virus ou logiciels malveillants</li>
            <li>
              Accès non autorisé ou altération des données transmises par l'utilisateur
            </li>
            <li>Tout contenu tiers publié, commenté ou lié</li>
          </ul>
        </section>

        {/* Section 8: Liens externes */}
        <section className="legal-section">
          <h2>
            <HiOutlineGlobe /> 8. Liens externes
          </h2>
          <p>
            Le site MIKANDA peut contenir des liens vers des sites externes.
            Mikanda SARL n'est pas responsable du contenu de ces sites tiers et ne
            peut être tenue responsable de leur disponibilité, de leurs conditions
            d'utilisation ou de tout préjudice qu'ils pourraient causer.
          </p>
          <p>
            Le lien vers un site externe ne constitue pas une approbation ou une
            recommandation de ce site.
          </p>
        </section>

        {/* Section 9: Signalement d'abus */}
        <section className="legal-section">
          <h2>
            <FiArrowRight /> 9. Signalement d'abus & Réclamations
          </h2>
          <p>
            Si vous constatez un contenu illicite, contraire à l'ordre public, à la
            moralité ou violant vos droits, vous pouvez le signaler à :
          </p>
          <div className="legal-contact">
            <p>
              <HiOutlineMail />{' '}
              <a href="mailto:abuse@mikanda.app">abuse@mikanda.app</a>
            </p>
            <p>
              <HiOutlinePhone /> +243862020954
            </p>
          </div>
          <p style={{ marginTop: '16px', fontSize: '0.95rem' }}>
            Les signalements sont traités dans un délai de 24 à 48 heures.
          </p>
        </section>

        {/* Section 10: Cookies & Tracking */}
        <section className="legal-section">
          <h2>
            <HiOutlineServer /> 10. Cookies et technologies de suivi
          </h2>
          <p>
            Le site MIKANDA utilise des cookies pour améliorer votre expérience de
            navigation. Ces cookies sont utilisés pour :
          </p>
          <ul>
            <li>Mémoriser vos préférences de connexion</li>
            <li>Analyser l'utilisation du site</li>
            <li>Améliorer les fonctionnalités</li>
          </ul>
          <p>
            Vous pouvez configurer votre navigateur pour refuser les cookies. Pour
            plus d'informations, consultez la section cookies du navigateur.
          </p>
        </section>

        {/* Section 11: Force majeure */}
        <section className="legal-section">
          <h2>
            <FiCheck /> 11. Force majeure
          </h2>
          <p>
            Mikanda SARL ne peut être tenue responsable de tout retard ou
            manquement dans l'exécution de ses obligations si ce retard ou
            manquement résulte d'un cas de force majeure, y compris notamment :
          </p>
          <ul>
            <li>Catastrophes naturelles</li>
            <li>Guerres ou attaques terroristes</li>
            <li>Pannes de réseaux lié à Internet</li>
            <li>Décisions gouvernementales</li>
            <li>Tout autre événement indépendant de notre volonté</li>
          </ul>
        </section>

        {/* Section 12: Modification des mentions légales */}
        <section className="legal-section">
          <h2>
            <HiOutlineDocumentText /> 12. Modification des mentions légales
          </h2>
          <p>
            Mikanda SARL se réserve le droit de modifier, à tout moment et sans
            préavis, les présentes mentions légales. Les modifications entrent en
            vigueur dès leur publication sur le site.
          </p>
        </section>

        {/* Section 13: Droit applicable */}
        <section className="legal-section">
          <h2>
            <HiOutlineLockClosed /> 13. Droit applicable & Juridiction
          </h2>
          <p>
            Les présentes mentions légales sont soumises à la loi congolaise. Tout
            litige relatif à ce site sera soumis aux tribunaux compétents de
            Kinshasa.
          </p>
        </section>

        {/* Section 14: Contact */}
        <section className="legal-section">
          <h2>
            <HiOutlineMail /> 14. Nous contacter
          </h2>
          <p>
            Pour toute question concernant ces mentions légales ou le site en
            général :
          </p>
          <div className="legal-contact">
            <p>
              <HiOutlineMail />{' '}
              <a href="mailto:support@mikanda.app">support@mikanda.app</a>
            </p>
            <p>
              <HiOutlinePhone /> +243862020954
            </p>
          </div>
        </section>
      </div>

      {/* ═══════ FOOTER ═══════ */}
      <div className="legal-footer">
        <Link to="/conditions" className="btn btn-secondary">
          <HiOutlineDocumentText /> Conditions d'utilisation
        </Link>
        <Link to="/confidentialite" className="btn btn-secondary">
          <HiOutlineLockClosed /> Politique de confidentialité
        </Link>
        <Link to="/" className="btn btn-accent">
          <HiOutlineHome /> Accueil
        </Link>
      </div>
    </div>
  );
}
