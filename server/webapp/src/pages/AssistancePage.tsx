import { useEffect, useState, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { demarcheService, type DemarcheDetail, type SubmissionLocation } from '@/services/demarches';
import { settingsService, type AppSettings } from '@/services/settings';
import { useLanguage } from '@/context';
import { HiOutlinePhone, HiOutlineMail, HiOutlineLink, HiOutlinePaperClip, HiOutlineLocationMarker, HiOutlineClock, HiOutlineClipboardList, HiOutlineMap, HiOutlineLockClosed, HiOutlineDocumentText, HiOutlineQuestionMarkCircle } from 'react-icons/hi';
import { BsBuildingsFill, BsBuilding, BsFlag, BsLifePreserver } from 'react-icons/bs';

/* Fix Leaflet default icons */
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl;
L.Icon.Default.mergeOptions({ iconRetinaUrl: markerIcon2x, iconUrl: markerIcon, shadowUrl: markerShadow });

type AssistTab = 'contacts' | 'locations' | 'faq';

export default function AssistancePage() {
  const { id } = useParams<{ id: string }>();
  const { t } = useLanguage();
  const [demarche, setDemarche] = useState<DemarcheDetail | null>(null);
  const [appSettings, setAppSettings] = useState<AppSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<AssistTab>('contacts');
  const [selectedLoc, setSelectedLoc] = useState<SubmissionLocation | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const mapRef = useRef<L.Map | null>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!id) return;
    Promise.all([
      demarcheService.getDemarche(Number(id)).then(({ data }) => setDemarche(data)),
      settingsService.getAppSettings().then(({ data }) => setAppSettings(data)).catch(() => {}),
    ]).finally(() => setLoading(false));
  }, [id]);

  // Initialize map when locations tab is shown
  useEffect(() => {
    if (tab !== 'locations' || !mapContainerRef.current || mapRef.current) return;
    if (!demarche?.submission_locations.length) return;

    const geoLocs = demarche.submission_locations.filter(l => l.latitude && l.longitude);

    const map = L.map(mapContainerRef.current, {
      center: geoLocs.length > 0
        ? [parseFloat(geoLocs[0].latitude), parseFloat(geoLocs[0].longitude)]
        : [-4.3250, 15.3222],
      zoom: 13,
    });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org">OpenStreetMap</a>',
      maxZoom: 18,
    }).addTo(map);

    geoLocs.forEach(loc => {
      const lat = parseFloat(loc.latitude);
      const lng = parseFloat(loc.longitude);
      if (isNaN(lat) || isNaN(lng)) return;
      const m = L.marker([lat, lng]).addTo(map);
      m.bindPopup(`<strong>${loc.display_name}</strong>${loc.address ? `<br><small>${loc.address}</small>` : ''}`);
      m.on('click', () => setSelectedLoc(loc));
    });

    if (geoLocs.length > 1) {
      const bounds = L.latLngBounds(
        geoLocs.map(l => [parseFloat(l.latitude), parseFloat(l.longitude)] as [number, number])
      );
      if (bounds.isValid()) map.fitBounds(bounds, { padding: [30, 30] });
    }

    mapRef.current = map;
    return () => { map.remove(); mapRef.current = null; };
  }, [tab, demarche]);

  if (loading) return <div className="page"><div className="loader"><div className="spinner" /><p>{t('common.loading')}</p></div></div>;
  if (!demarche) return <div className="page"><div className="empty-state"><p>{t('assistance.notFound')}</p><Link to="/demarches" className="btn btn-primary">{t('assistance.viewDemarches')}</Link></div></div>;

  const hasContacts = demarche.assistances.length > 0 || appSettings;
  const hasLocations = demarche.submission_locations.length > 0;
  const hasFaq = demarche.faqs.length > 0;
  const geoCount = demarche.submission_locations.filter(l => l.latitude && l.longitude).length;

  return (
    <div className="page ap-page">
      {/* ═══ Breadcrumb ═══ */}
      <div className="ap-breadcrumb">
        <Link to="/demarches">{t('nav.demarches')}</Link>
        <span className="ap-sep">›</span>
        <Link to={`/demarches/${demarche.id}`}>{demarche.display_title}</Link>
        <span className="ap-sep">›</span>
        <span>{t('assistance.title')}</span>
      </div>

      {/* ═══ Header ═══ */}
      <div className="ap-header">
        <h1><BsLifePreserver /> {t('assistance.headerTitle')}</h1>
        <p className="ap-header-sub">{demarche.display_title}</p>
      </div>

      {/* ═══ Quick actions ═══ */}
      <div className="ap-quick">
        {demarche.assistances.some(a => a.contact) && (
          <a href={`tel:${demarche.assistances[0].contact}`} className="ap-quick-btn">
            <span><HiOutlinePhone /></span>
            <div><strong>{t('assistance.quick.call')}</strong><small>{demarche.assistances[0].contact}</small></div>
          </a>
        )}
        {demarche.assistances.some(a => a.email) && (
          <a href={`mailto:${demarche.assistances.find(a => a.email)!.email}`} className="ap-quick-btn">
            <span><HiOutlineMail /></span>
            <div><strong>{t('assistance.quick.email')}</strong><small>{demarche.assistances.find(a => a.email)!.email}</small></div>
          </a>
        )}
        {hasLocations && (
          <button className="ap-quick-btn" onClick={() => setTab('locations')}>
            <span><HiOutlineLocationMarker /></span>
            <div><strong>{t('assistance.quick.locations')}</strong><small>{t('assistance.offices', { count: demarche.submission_locations.length })}</small></div>
          </button>
        )}
        <Link to={`/demarches/${demarche.id}`} className="ap-quick-btn">
          <span><HiOutlineClipboardList /></span>
          <div><strong>{t('assistance.quick.viewDemarche')}</strong><small>{t('assistance.quick.stepsAndDocs')}</small></div>
        </Link>
      </div>

      {/* ═══ Tabs ═══ */}
      <div className="ap-tabs">
        {hasContacts && (
          <button className={`tab ${tab === 'contacts' ? 'active' : ''}`} onClick={() => setTab('contacts')}>
            <HiOutlinePhone /> {t('assistance.tabs.contacts')}
          </button>
        )}
        {hasLocations && (
          <button className={`tab ${tab === 'locations' ? 'active' : ''}`} onClick={() => setTab('locations')}>
            <HiOutlineLocationMarker /> {t('assistance.tabs.locations', { count: demarche.submission_locations.length })}
          </button>
        )}
        {hasFaq && (
          <button className={`tab ${tab === 'faq' ? 'active' : ''}`} onClick={() => setTab('faq')}>
            <HiOutlineQuestionMarkCircle /> FAQ ({demarche.faqs.length})
          </button>
        )}
      </div>

      {/* ═══ TAB: Contacts ═══ */}
      {tab === 'contacts' && (
        <div className="ap-content">
          {demarche.assistances.map(a => (
            <div key={a.id} className="ap-contact-card">
              {a.contact && (
                <div className="ap-contact-row">
                  <span className="ap-contact-icon"><HiOutlinePhone /></span>
                  <div>
                    <strong>{t('assistance.contact.phone')}</strong>
                    <p><a href={`tel:${a.contact}`}>{a.contact}</a></p>
                  </div>
                </div>
              )}
              {a.email && (
                <div className="ap-contact-row">
                  <span className="ap-contact-icon"><HiOutlineMail /></span>
                  <div>
                    <strong>{t('assistance.contact.email')}</strong>
                    <p><a href={`mailto:${a.email}`}>{a.email}</a></p>
                  </div>
                </div>
              )}
              {a.useful_links && (
                <div className="ap-contact-row">
                  <span className="ap-contact-icon"><HiOutlineLink /></span>
                  <div>
                    <strong>{t('assistance.contact.usefulLinks')}</strong>
                    <ul className="ap-links-list">
                      {a.useful_links.split('\n').filter(Boolean).map((link, i) => {
                        const url = link.trim();
                        return (
                          <li key={i}>
                            <a href={url} target="_blank" rel="noopener noreferrer">
                              {url.replace(/^https?:\/\//, '').split('/')[0]}
                            </a>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </div>
              )}
              {a.related_documents && (
                <div className="ap-contact-row">
                  <span className="ap-contact-icon"><HiOutlinePaperClip /></span>
                  <div>
                    <strong>{t('assistance.contact.relatedDocs')}</strong>
                    <p>{a.related_documents}</p>
                  </div>
                </div>
              )}
            </div>
          ))}

          {/* Global contact info from app settings */}
          {appSettings && (appSettings.contact_email || appSettings.contact_phone) && (
            <div className="ap-global-contact">
              <h3><HiOutlinePhone /> {t('assistance.globalContact')}</h3>
              <div className="ap-global-grid">
                {appSettings.contact_phone && (
                  <a href={`tel:${appSettings.contact_phone}`} className="ap-global-item">
                    <span><HiOutlinePhone /></span>
                    <div><strong>{t('assistance.contact.phone')}</strong><p>{appSettings.contact_phone}</p></div>
                  </a>
                )}
                {appSettings.contact_email && (
                  <a href={`mailto:${appSettings.contact_email}`} className="ap-global-item">
                    <span><HiOutlineMail /></span>
                    <div><strong>{t('assistance.contact.email')}</strong><p>{appSettings.contact_email}</p></div>
                  </a>
                )}
                {appSettings.terms_url && (
                  <a href={appSettings.terms_url} target="_blank" rel="noopener noreferrer" className="ap-global-item">
                    <span><HiOutlineDocumentText /></span>
                    <div><strong>{t('assistance.terms')}</strong><p>{t('assistance.viewTerms')}</p></div>
                  </a>
                )}
                {appSettings.privacy_url && (
                  <a href={appSettings.privacy_url} target="_blank" rel="noopener noreferrer" className="ap-global-item">
                    <span><HiOutlineLockClosed /></span>
                    <div><strong>{t('assistance.privacy')}</strong><p>{t('assistance.viewPrivacy')}</p></div>
                  </a>
                )}
              </div>
            </div>
          )}

          {demarche.assistances.length === 0 && (
            <div className="ap-empty">
              <p>{t('assistance.noContact')}</p>
            </div>
          )}
        </div>
      )}

      {/* ═══ TAB: Locations ═══ */}
      {tab === 'locations' && (
        <div className="ap-content">
          {/* Map */}
          {geoCount > 0 && (
            <div className="ap-map-wrap">
              <div ref={mapContainerRef} className="ap-map-leaflet" />
            </div>
          )}

          {/* Location cards */}
          <div className="ap-loc-list">
            {demarche.submission_locations.map(loc => (
              <div
                key={loc.id}
                className={`ap-loc-card ${selectedLoc?.id === loc.id ? 'ap-loc-active' : ''}`}
                onClick={() => {
                  setSelectedLoc(loc);
                  if (mapRef.current && loc.latitude && loc.longitude) {
                    const lat = parseFloat(loc.latitude);
                    const lng = parseFloat(loc.longitude);
                    if (!isNaN(lat) && !isNaN(lng)) mapRef.current.flyTo([lat, lng], 16, { duration: 1 });
                  }
                }}
              >
                <div className="ap-loc-header">
                  <h4>{loc.display_name}</h4>
                  {loc.latitude && loc.longitude && <span className="ap-loc-geo"><HiOutlineLocationMarker /></span>}
                </div>
                <div className="ap-loc-details">
                  {loc.address && <div className="ap-loc-row"><span><HiOutlineLocationMarker /></span><span>{loc.address}</span></div>}
                  {loc.commune && <div className="ap-loc-row"><span><BsBuildingsFill /></span><span>{t('assistance.location.commune')}: {loc.commune}</span></div>}
                  {loc.city && <div className="ap-loc-row"><span><BsBuilding /></span><span>{loc.city}</span></div>}
                  {loc.opening_hours && <div className="ap-loc-row"><span><HiOutlineClock /></span><span>{loc.opening_hours}</span></div>}
                  {loc.phone && <div className="ap-loc-row"><span><HiOutlinePhone /></span><span><a href={`tel:${loc.phone}`}>{loc.phone}</a></span></div>}
                  {loc.landmark && <div className="ap-loc-row"><span><BsFlag /></span><span>{t('assistance.location.landmark')}: {loc.landmark}</span></div>}
                </div>
                {loc.latitude && loc.longitude && (
                  <a
                    href={`https://www.google.com/maps?q=${loc.latitude},${loc.longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-sm btn-secondary ap-loc-gmaps"
                    onClick={e => e.stopPropagation()}
                  >
                    Google Maps →
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ═══ TAB: FAQ ═══ */}
      {tab === 'faq' && (
        <div className="ap-content">
          <div className="ap-faq-list">
            {demarche.faqs.map((f, i) => (
              <div
                key={f.id}
                className={`ap-faq-item ${openFaq === i ? 'ap-faq-open' : ''}`}
              >
                <button
                  className="ap-faq-question"
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                >
                  <span className="ap-faq-num">{i + 1}</span>
                  <span>{f.display_question}</span>
                  <span className="ap-faq-chevron">{openFaq === i ? '▲' : '▼'}</span>
                </button>
                {openFaq === i && (
                  <div className="ap-faq-answer">
                    <p>{f.display_answer}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ═══ Navigation ═══ */}
      <div className="ap-nav-bottom">
        <Link to={`/demarches/${demarche.id}`} className="btn btn-secondary">← {t('assistance.backToDemarche')}</Link>
        <Link to="/carte" className="btn btn-primary"><HiOutlineMap /> {t('assistance.viewAllOffices')}</Link>
      </div>
    </div>
  );
}
