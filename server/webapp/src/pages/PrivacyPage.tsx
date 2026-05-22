import { Link } from 'react-router-dom';
import {
  HiOutlineLockClosed,
  HiOutlineShieldCheck,
  HiOutlineKey,
  HiOutlineMail,
  HiOutlinePhone,
  HiOutlineDocumentText,
  HiOutlineHome,
  HiOutlineEye,
  HiOutlineUserGroup,
} from 'react-icons/hi';
import { BsShieldLock, BsDatabase } from 'react-icons/bs';
import { FiSlash, FiArrowRight } from 'react-icons/fi';

export default function PrivacyPage() {
  const lastUpdated = 'Dernière mise à jour : 29 mars 2026';

  return (
    <div className="page legal-page">
      {/* ═══════ HEADER ═══════ */}
      <div className="legal-header">
        <div className="legal-header-decor">
          <HiOutlineLockClosed className="legal-float-doc legal-float-1" />
          <HiOutlineShieldCheck className="legal-float-doc legal-float-2" />
          <HiOutlineKey className="legal-float-doc legal-float-3" />
          <HiOutlineDocumentText className="legal-float-doc legal-float-4" />
          <HiOutlineEye className="legal-float-doc legal-float-5" />
          <HiOutlineUserGroup className="legal-float-doc legal-float-6" />
        </div>
        <h1>
          <HiOutlineLockClosed /> Politique de Confidentialité
        </h1>
        <p className="legal-updated">{lastUpdated}</p>
      </div>

      {/* ═══════ CONTENT ═══════ */}
      <div className="legal-content">
        {/* Section 1: Introduction */}
        <section className="legal-section">
          <h2>
            <HiOutlineShieldCheck /> 1. Introduction
          </h2>
          <p>
            MIKANDA (« la Plateforme ») s'engage à protéger la vie privée et les
            données personnelles de ses utilisateurs en République Démocratique du
            Congo et partout dans le monde. Cette politique décrit comment nous
            collectons, utilisons et protégeons vos informations.
          </p>
        </section>

        {/* Section 2: Données collectées */}
        <section className="legal-section">
          <h2>
            <HiOutlineEye /> 2. Données collectées
          </h2>
          <p>
            Nous collectons uniquement les données nécessaires au fonctionnement du
            service :
          </p>
          <ul>
            <li>
              <strong>Informations de compte :</strong> nom, prénom, email, numéro
              de téléphone, ville de résidence
            </li>
            <li>
              <strong>Données de démarches :</strong> historique de consultation,
              pré-dossiers, listes de vérification
            </li>
            <li>
              <strong>Données de réservation :</strong> services réservés, dates et
              informations liées
            </li>
            <li>
              <strong>Données techniques :</strong> adresse IP, type de navigateur,
              pages visitées (anonymisées)
            </li>
          </ul>
          <div className="legal-highlight">
            <span className="legal-highlight-icon">
              <HiOutlineShieldCheck />
            </span>
            <p>
              Nous ne collectons <strong>jamais</strong> vos documents d'identité
              originaux, données bancaires ou mots de passe en clair.
            </p>
          </div>
        </section>

        {/* Section 3: Utilisation des données */}
        <section className="legal-section">
          <h2>
            <FiArrowRight /> 3. Utilisation des données
          </h2>
          <p>Vos données sont utilisées exclusivement pour :</p>
          <ul>
            <li>Fournir et améliorer le service de guidage administratif</li>
            <li>Gérer votre compte et vos pré-dossiers</li>
            <li>
              Vous envoyer des notifications et rappels relatifs à vos démarches
            </li>
            <li>Faciliter vos réservations auprès de nos partenaires vérifiés</li>
            <li>Générer des statistiques anonymisées d'utilisation</li>
          </ul>
        </section>

        {/* Section 4: Partage des données */}
        <section className="legal-section">
          <h2>
            <HiOutlineUserGroup /> 4. Partage des données
          </h2>
          <div className="legal-highlight">
            <span className="legal-highlight-icon">
              <FiSlash />
            </span>
            <p>
              Vos informations personnelles ne sont{' '}
              <strong>jamais vendues</strong> à des tiers. Nous ne partageons vos
              données qu'avec :
            </p>
          </div>
          <ul>
            <li>
              <strong>Partenaires vérifiés :</strong> uniquement les informations
              nécessaires à la réservation de services (nom, contact)
            </li>
            <li>
              <strong>Administrations publiques :</strong> dans le cadre de vos
              démarches, à votre demande explicite
            </li>
            <li>
              <strong>Obligations légales :</strong> si requis par la loi congolaise
            </li>
          </ul>
        </section>

        {/* Section 5: Sécurité des données */}
        <section className="legal-section">
          <h2>
            <BsShieldLock /> 5. Sécurité des données
          </h2>
          <div className="legal-security-grid">
            <div className="legal-security-item">
              <span>
                <BsShieldLock />
              </span>
              <div>
                <strong>Chiffrement SSL/TLS</strong>
                <p>Toutes les communications sont chiffrées de bout en bout.</p>
              </div>
            </div>
            <div className="legal-security-item">
              <span>
                <BsDatabase />
              </span>
              <div>
                <strong>Sauvegardes quotidiennes</strong>
                <p>Vos données sont sauvegardées quotidiennement sur des serveurs sécurisés.</p>
              </div>
            </div>
            <div className="legal-security-item">
              <span>
                <HiOutlineKey />
              </span>
              <div>
                <strong>Mots de passe hachés</strong>
                <p>Les mots de passe sont stockés sous forme hachée (jamais en clair).</p>
              </div>
            </div>
            <div className="legal-security-item">
              <span>
                <HiOutlineShieldCheck />
              </span>
              <div>
                <strong>Accès restreint</strong>
                <p>Seul le personnel autorisé a accès aux données utilisateur.</p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 6: Vos droits */}
        <section className="legal-section">
          <h2>
            <HiOutlineEye /> 6. Vos droits
          </h2>
          <p>
            Conformément à la législation en vigueur, vous avez le droit de :
          </p>
          <ul>
            <li>
              <strong>Accéder</strong> à l'ensemble de vos données personnelles
            </li>
            <li>
              <strong>Rectifier</strong> toute information inexacte
            </li>
            <li>
              <strong>Supprimer</strong> votre compte et toutes les données associées
            </li>
            <li>
              <strong>Exporter</strong> vos données dans un format lisible
            </li>
            <li>
              <strong>Retirer</strong> votre consentement à tout moment
            </li>
          </ul>
          <p>
            Pour exercer ces droits, contactez-nous à{' '}
            <a href="mailto:support@mikanda.app" style={{ color: 'var(--color-accent)', fontWeight: 500 }}>
              support@mikanda.app
            </a>
            .
          </p>
        </section>

        {/* Section 7: Conservation des données */}
        <section className="legal-section">
          <h2>
            <BsDatabase /> 7. Conservation des données
          </h2>
          <p>
            Vos données sont conservées tant que votre compte est actif. En cas de
            suppression de compte, toutes les données personnelles sont effacées
            dans un délai de <strong>30 jours</strong>. Les données anonymisées et
            statistiques peuvent être conservées plus longtemps.
          </p>
        </section>

        {/* Section 8: Nous contacter */}
        <section className="legal-section">
          <h2>
            <HiOutlineMail /> 8. Nous contacter
          </h2>
          <p>
            Pour toute question relative à la protection de vos données, contactez
            notre Délégué à la Protection des Données :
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
