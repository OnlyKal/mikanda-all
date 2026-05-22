import { Link } from 'react-router-dom';
import {
  HiOutlineDocumentText,
  HiOutlineLockClosed,
  HiOutlineMail,
  HiOutlinePhone,
  HiOutlineRefresh,
  HiOutlineHome,
  HiOutlineExclamationCircle,
  HiOutlineCheckCircle,
} from 'react-icons/hi';
import {
  FiInfo,
  FiCheck,
  FiAlertTriangle,
  FiStar,
} from 'react-icons/fi';

export default function TermsPage() {
  const lastUpdated = 'Dernière mise à jour : 29 mars 2026';

  return (
    <div className="page legal-page">
      {/* ═══════ HEADER ═══════ */}
      <div className="legal-header">
        <div className="legal-header-decor">
          <HiOutlineDocumentText className="legal-float-doc legal-float-1" />
          <HiOutlineDocumentText className="legal-float-doc legal-float-2" />
          <HiOutlineLockClosed className="legal-float-doc legal-float-3" />
          <HiOutlineDocumentText className="legal-float-doc legal-float-4" />
          <HiOutlineExclamationCircle className="legal-float-doc legal-float-5" />
          <HiOutlineCheckCircle className="legal-float-doc legal-float-6" />
        </div>
        <h1>
          <HiOutlineDocumentText /> Conditions Générales d'Utilisation
        </h1>
        <p className="legal-updated">{lastUpdated}</p>
      </div>

      {/* ═══════ CONTENT ═══════ */}
      <div className="legal-content">
        {/* Section 1: Objet */}
        <section className="legal-section">
          <h2>
            <FiInfo /> 1. Objet
          </h2>
          <p>
            Les présentes Conditions Générales d'Utilisation (« CGU ») régissent
            l'utilisation de la plateforme <strong>MIKANDA</strong>, un service
            d'orientation et d'accompagnement dans les démarches administratives
            en République Démocratique du Congo.
          </p>
        </section>

        {/* Section 2: Accès et inscription */}
        <section className="legal-section">
          <h2>
            <HiOutlineLockClosed /> 2. Accès et inscription
          </h2>
          <ul>
            <li>
              L'accès à la consultation des démarches est{' '}
              <strong>gratuit et ouvert à tous</strong>.
            </li>
            <li>
              Certaines fonctionnalités (pré-dossiers, historique, réservations)
              nécessitent la création d'un compte.
            </li>
            <li>
              L'utilisateur s'engage à fournir des informations exactes lors de
              l'inscription.
            </li>
            <li>
              Le mot de passe doit contenir au minimum <strong>8 caractères</strong>.
            </li>
          </ul>
        </section>

        {/* Section 3: Nature du service */}
        <section className="legal-section">
          <h2>
            <HiOutlineExclamationCircle /> 3. Nature du service
          </h2>
          <div className="legal-highlight">
            <span className="legal-highlight-icon">
              <FiInfo />
            </span>
            <p>
              MIKANDA est un <strong>service d'information et d'orientation</strong>
              . La plateforme ne se substitue pas aux administrations publiques et
              ne délivre pas de documents officiels.
            </p>
          </div>
          <p>
            Les informations sont fournies à titre indicatif et sont régulièrement
            vérifiées auprès des sources disponibles et des administrations concernées.
          </p>
        </section>

        {/* Section 4: Sources d'information */}
        <section className="legal-section">
          <h2>
            <HiOutlineDocumentText /> 4. Sources d'information
          </h2>
          <p>Les informations publiées sur MIKANDA proviennent de :</p>
          <ul>
            <li>Les textes officiels et journaux officiels de la RDC</li>
            <li>Les sites web des ministères et administrations publiques</li>
            <li>Les consultations directes auprès des agents administratifs</li>
            <li>Les retours et signalements de la communauté d'utilisateurs</li>
          </ul>
          <div className="legal-highlight">
            <span className="legal-highlight-icon">
              <HiOutlineRefresh />
            </span>
            <p>
              Nos équipes vérifient et mettent à jour les informations régulièrement.
              Chaque démarche affiche la date de sa dernière mise à jour.
            </p>
          </div>
        </section>

        {/* Section 5: Partenaires */}
        <section className="legal-section">
          <h2>
            <FiStar /> 5. Partenaires
          </h2>
          <p>
            MIKANDA référence des partenaires (cybers, agences, imprimeries) pour
            faciliter vos démarches.
          </p>
          <ul>
            <li>
              Les partenaires <strong>vérifiés</strong> <FiCheck /> ont été
              contrôlés par notre équipe.
            </li>
            <li>
              Les partenaires <strong>en vedette</strong> <FiStar /> sont mis en
              avant sur la base de critères de qualité et de fiabilité.
            </li>
            <li>
              MIKANDA n'est pas responsable des services rendus par les partenaires
              tiers.
            </li>
          </ul>
        </section>

        {/* Section 6: Réservations */}
        <section className="legal-section">
          <h2>
            <HiOutlineCheckCircle /> 6. Réservations
          </h2>
          <ul>
            <li>
              La réservation d'un service via MIKANDA constitue une prise de
              rendez-vous, non un engagement de paiement en ligne.
            </li>
            <li>
              Les annulations sont possibles tant que la réservation est au statut
              « En attente ».
            </li>
            <li>
              Un code de référence unique est attribué à chaque réservation pour
              suivi.
            </li>
          </ul>
        </section>

        {/* Section 7: Responsabilités de l'utilisateur */}
        <section className="legal-section">
          <h2>
            <HiOutlineLockClosed /> 7. Responsabilités de l'utilisateur
          </h2>
          <ul>
            <li>Ne pas diffuser de fausses informations ou contenus illicites.</li>
            <li>Sécuriser ses identifiants de connexion.</li>
            <li>
              Vérifier les informations auprès des administrations avant d'engager
              des frais.
            </li>
            <li>Signaler toute information erronée ou obsolète.</li>
          </ul>
        </section>

        {/* Section 8: Propriété intellectuelle */}
        <section className="legal-section">
          <h2>
            <HiOutlineDocumentText /> 8. Propriété intellectuelle
          </h2>
          <p>
            L'ensemble du contenu de la plateforme (textes, graphiques, logos,
            images) est protégé par le droit d'auteur. Toute reproduction non
            autorisée est interdite. Les informations administratives publiques
            restent la propriété de l'État congolais.
          </p>
        </section>

        {/* Section 9: Limitation de responsabilité */}
        <section className="legal-section">
          <h2>
            <FiAlertTriangle /> 9. Limitation de responsabilité
          </h2>
          <p>
            MIKANDA met tout en œuvre pour fournir des informations exactes et à
            jour. Toutefois, la plateforme ne saurait être tenue responsable en
            cas :
          </p>
          <ul>
            <li>D'erreurs ou omissions dans les informations publiées</li>
            <li>
              De modifications de procédures par les administrations sans
              notification préalable
            </li>
            <li>D'interruptions temporaires du service pour maintenance</li>
            <li>De dysfonctionnements liés à la connexion Internet de l'utilisateur</li>
          </ul>
        </section>

        {/* Section 10: Modification des CGU */}
        <section className="legal-section">
          <h2>
            <HiOutlineRefresh /> 10. Modification des CGU
          </h2>
          <p>
            MIKANDA se réserve le droit de modifier les présentes conditions. Les
            utilisateurs seront notifiés de toute modification substantielle.
            L'utilisation continue de la plateforme après modification vaut
            acceptation des nouvelles conditions.
          </p>
        </section>

        {/* Section 11: Contact */}
        <section className="legal-section">
          <h2>
            <HiOutlineMail /> 11. Nous contacter
          </h2>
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
        <Link to="/confidentialite" className="btn btn-secondary">
          <HiOutlineLockClosed /> Politique de confidentialité
        </Link>
        <Link to="/mentions-legales" className="btn btn-secondary">
          <HiOutlineDocumentText /> Mentions légales
        </Link>
        <Link to="/" className="btn btn-accent">
          <HiOutlineHome /> Accueil
        </Link>
      </div>
    </div>
  );
}
