import { useEffect, useState, useRef, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { demarcheService, type GlobalSubmissionLocation } from '@/services/demarches';
import { settingsService, type Ministry } from '@/services/settings';
import { useLanguage } from '@/context';
import { HiOutlineLocationMarker, HiOutlineClock, HiOutlinePhone, HiOutlineMail, HiOutlineGlobe, HiOutlineClipboardList, HiOutlineMap } from 'react-icons/hi';
import { BsBuilding, BsBuildingsFill, BsFlag } from 'react-icons/bs';
import { FiList, FiX, FiMapPin, FiNavigation, FiExternalLink } from 'react-icons/fi';

/* ── Fix Leaflet default marker icons ──────────────────────── */
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

/* ── Constants ─────────────────────────────────────────────── */
const KINSHASA: [number, number] = [-4.3250, 15.3222];

const escapeHtml = (value: string) =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

const pulseMarkerIcon = L.divIcon({
  className: 'map-pulse-marker-wrap',
  html: '<span class="map-pulse-ring"></span><span class="map-pulse-dot"></span>',
  iconSize: [26, 26],
  iconAnchor: [13, 13],
});

export default function MapPage() {
  const { language } = useLanguage();
  const mapRef = useRef<L.Map | null>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const markersRef = useRef<L.LayerGroup | null>(null);
  const focusMarkerRef = useRef<L.Marker | null>(null);
  const didAutoFocusRef = useRef(false);

  const [searchParams] = useSearchParams();

  const [locations, setLocations] = useState<GlobalSubmissionLocation[]>([]);
  const [ministries, setMinistries] = useState<Ministry[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedLoc, setSelectedLoc] = useState<GlobalSubmissionLocation | null>(null);
  const [view, setView] = useState<'map' | 'list'>('map');

  const targetFromQuery = useMemo(() => {
    const latRaw = searchParams.get('lat');
    const lngRaw = searchParams.get('lng');
    if (!latRaw || !lngRaw) return null;

    const lat = parseFloat(latRaw);
    const lng = parseFloat(lngRaw);
    if (Number.isNaN(lat) || Number.isNaN(lng)) return null;

    return {
      lat,
      lng,
      name: searchParams.get('name') || 'Lieu sélectionné',
      address: searchParams.get('address') || '',
    };
  }, [searchParams]);

  // Fetch data (refresh on language change)
  useEffect(() => {
    Promise.all([
      demarcheService.getAllLocations().then(({ data }) => {
        const list = Array.isArray(data) ? data : data.results ?? [];
        setLocations(list);
      }),
      settingsService.getMinistries().then(({ data }) => {
        const list = Array.isArray(data) ? data : (data as unknown as { results: Ministry[] }).results ?? [];
        setMinistries(list.filter(m => m.is_active));
      }),
    ]).catch(() => {}).finally(() => setLoading(false));
  }, [language]);

  // Geo locations (with coordinates)
  const geoLocations = useMemo(
    () => locations.filter(l => l.latitude && l.longitude),
    [locations]
  );

  useEffect(() => {
    didAutoFocusRef.current = false;
  }, [targetFromQuery]);

  // Initialize map (must run after loading is complete so container exists)
  useEffect(() => {
    if (loading) return;
    if (!mapContainerRef.current || mapRef.current) return;
    const map = L.map(mapContainerRef.current, {
      center: KINSHASA,
      zoom: 12,
      scrollWheelZoom: true,
    });
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
      maxZoom: 20,
      subdomains: 'abcd',
    }).addTo(map);
    markersRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    // Force recalculate size after mount
    setTimeout(() => map.invalidateSize(), 100);

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [loading]);

  // Update markers
  useEffect(() => {
    if (!markersRef.current || !mapRef.current) return;
    markersRef.current.clearLayers();

    geoLocations.forEach(loc => {
      const lat = parseFloat(loc.latitude);
      const lng = parseFloat(loc.longitude);
      if (isNaN(lat) || isNaN(lng)) return;

      // Skip creating marker if it's the focused location (to avoid duplicate markers)
      if (targetFromQuery && 
          Math.abs(lat - targetFromQuery.lat) < 0.00001 && 
          Math.abs(lng - targetFromQuery.lng) < 0.00001) {
        return;
      }

      const marker = L.marker([lat, lng]).addTo(markersRef.current!);
      marker.bindPopup(`
        <div class="map-popup">
          <div class="map-popup-header"><strong>${escapeHtml(loc.display_name)}</strong></div>
          ${loc.address ? `<div class="map-popup-body">${escapeHtml(loc.address)}</div>` : (loc.commune ? `<div class="map-popup-body">${escapeHtml(loc.commune)}</div>` : '')}
        </div>
      `, { className: 'map-custom-popup', maxWidth: 260, offset: [0, -25] });
      marker.on('click', () => setSelectedLoc(loc));
    });

    // Fit bounds when there is no explicit target from query params.
    if (!targetFromQuery && geoLocations.length > 0) {
      const bounds = L.latLngBounds(
        geoLocations
          .map(l => [parseFloat(l.latitude), parseFloat(l.longitude)] as [number, number])
          .filter(([lat, lng]) => !isNaN(lat) && !isNaN(lng))
      );
      if (bounds.isValid()) mapRef.current.fitBounds(bounds, { padding: [40, 40] });
    }
  }, [geoLocations, targetFromQuery]);

  useEffect(() => {
    if (!mapRef.current || !targetFromQuery || didAutoFocusRef.current) return;

    didAutoFocusRef.current = true;
    setView('map');

    if (focusMarkerRef.current) {
      focusMarkerRef.current.remove();
      focusMarkerRef.current = null;
    }

    mapRef.current.flyTo([targetFromQuery.lat, targetFromQuery.lng], 17, { duration: 1.2 });

    const marker = L.marker([targetFromQuery.lat, targetFromQuery.lng], { icon: pulseMarkerIcon }).addTo(mapRef.current);
    marker.bindPopup(
      `<div class="map-popup map-popup-focused">
        <div class="map-popup-header"><strong>${escapeHtml(targetFromQuery.name)}</strong></div>
        ${targetFromQuery.address ? `<div class="map-popup-body">${escapeHtml(targetFromQuery.address)}</div>` : ''}
      </div>`, { className: 'map-custom-popup', maxWidth: 260, offset: [0, -25] }
    );
    marker.openPopup();
    focusMarkerRef.current = marker;

    const matched = locations.find((loc) => {
      if (!loc.latitude || !loc.longitude) return false;
      const lat = parseFloat(loc.latitude);
      const lng = parseFloat(loc.longitude);
      return Math.abs(lat - targetFromQuery.lat) < 0.00001 && Math.abs(lng - targetFromQuery.lng) < 0.00001;
    });
    if (matched) setSelectedLoc(matched);
  }, [targetFromQuery, locations]);

  // Invalidate map size when switching to map view
  useEffect(() => {
    if (view === 'map' && mapRef.current) {
      setTimeout(() => mapRef.current?.invalidateSize(), 50);
    }
  }, [view]);

  // Fly to selected
  const flyTo = (loc: GlobalSubmissionLocation) => {
    setSelectedLoc(loc);
    setView('map');
    if (mapRef.current && loc.latitude && loc.longitude) {
      const lat = parseFloat(loc.latitude);
      const lng = parseFloat(loc.longitude);
      if (!isNaN(lat) && !isNaN(lng)) {
        mapRef.current.flyTo([lat, lng], 16, { duration: 1 });
      }
    }
  };

  if (loading) {
    return (
      <div className="page map-page">
        <div className="map-loading">
          <div className="map-loading-spinner">
            <FiMapPin className="map-loading-icon" />
          </div>
          <p className="map-loading-text">Chargement de la carte…</p>
          <p className="map-loading-hint">Préparation des {locations.length || ''} points d'intérêt</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page map-page">
      {/* ═══ Header ═══ */}
      <div className="map-header">
        <div>
          <h1><HiOutlineLocationMarker /> Carte des bureaux</h1>
          <p className="map-header-sub">
            {locations.length} lieu{locations.length !== 1 ? 'x' : ''} administratif{locations.length !== 1 ? 's' : ''} référencés
          </p>
        </div>
        <div className="map-view-toggle">
          <button className={`tab ${view === 'map' ? 'active' : ''}`} onClick={() => setView('map')}><HiOutlineMap /> Carte</button>
          <button className={`tab ${view === 'list' ? 'active' : ''}`} onClick={() => setView('list')}><FiList /> Liste</button>
        </div>
      </div>

      {/* ═══ Stats ═══ */}
      <div className="map-stats">
        <span>{locations.length} lieu{locations.length !== 1 ? 'x' : ''}</span>
        <span className="map-stats-sep">·</span>
        <span>{geoLocations.length} géolocalisé{geoLocations.length !== 1 ? 's' : ''}</span>
      </div>

      {/* ═══ Map view ═══ */}
      <div className={`map-container ${view === 'map' ? '' : 'map-hidden'}`}>
        <div ref={mapContainerRef} className="map-leaflet" />

        {/* Side panel for selected location */}
        {selectedLoc && (
          <div className="map-side-panel">
            <div className="map-panel-header">
              <button className="map-panel-close" onClick={() => setSelectedLoc(null)}><FiX /></button>
              <h3>{selectedLoc.display_name}</h3>
            </div>
            <div className="map-panel-body">
              {selectedLoc.demarche_title && (
                <Link to={`/demarches/${selectedLoc.demarche}`} className="map-panel-demarche">
                  <HiOutlineClipboardList /> {selectedLoc.demarche_title}
                </Link>
              )}
              <div className="map-panel-details">
                {selectedLoc.address && <div className="map-panel-row"><span><HiOutlineLocationMarker /></span><span>{selectedLoc.address}</span></div>}
                {selectedLoc.commune && <div className="map-panel-row"><span><BsBuildingsFill /></span><span>Commune : {selectedLoc.commune}</span></div>}
                {selectedLoc.city && <div className="map-panel-row"><span><BsBuilding /></span><span>{selectedLoc.city}</span></div>}
                {selectedLoc.opening_hours && <div className="map-panel-row"><span><HiOutlineClock /></span><span>{selectedLoc.opening_hours}</span></div>}
                {selectedLoc.phone && <div className="map-panel-row"><span><HiOutlinePhone /></span><span>{selectedLoc.phone}</span></div>}
                {selectedLoc.landmark && <div className="map-panel-row"><span><BsFlag /></span><span>Repère : {selectedLoc.landmark}</span></div>}
              </div>
              {selectedLoc.latitude && selectedLoc.longitude && (
                <div className="map-panel-actions">
                  <button
                    type="button"
                    className="btn btn-primary map-panel-gmaps"
                    onClick={() => flyTo(selectedLoc)}
                  >
                    <FiNavigation /> Recentrer
                  </button>
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${selectedLoc.latitude},${selectedLoc.longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-secondary map-panel-external"
                  >
                    <FiExternalLink /> Itinéraire
                  </a>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ═══ List view ═══ */}
      {view === 'list' && (
        <div className="map-list">
          {locations.length === 0 ? (
            <div className="map-empty">
              <div className="map-empty-icon"><HiOutlineLocationMarker /></div>
              <h3 className="map-empty-title">Aucun lieu trouvé</h3>
              <p className="map-empty-text">Aucun lieu administratif n'est disponible pour le moment.</p>
            </div>
          ) : (
            locations.map(loc => (
              <div
                key={loc.id}
                className={`map-loc-card ${selectedLoc?.id === loc.id ? 'map-loc-active' : ''}`}
                onClick={() => flyTo(loc)}
              >
                <div className="map-loc-top">
                  <div className="map-loc-info">
                    <strong>{loc.display_name}</strong>
                    {loc.demarche_title && <span className="map-loc-demarche">{loc.demarche_title}</span>}
                  </div>
                  {loc.latitude && loc.longitude ? (
                    <span className="map-loc-geo" title="Géolocalisé"><HiOutlineLocationMarker /></span>
                  ) : (
                    <span className="map-loc-nogeo" title="Non géolocalisé">—</span>
                  )}
                </div>
                <div className="map-loc-meta">
                  {loc.address && <span><HiOutlineLocationMarker /> {loc.address}</span>}
                  {loc.commune && <span><BsBuildingsFill /> {loc.commune}</span>}
                  {loc.city && <span><BsBuilding /> {loc.city}</span>}
                  {loc.opening_hours && <span><HiOutlineClock /> {loc.opening_hours}</span>}
                  {loc.phone && <span><HiOutlinePhone /> {loc.phone}</span>}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ═══ Ministries section ═══ */}
      {ministries.length > 0 && (
        <section className="map-ministries">
          <h2><BsBuilding /> Ministères & Administrations</h2>
          <div className="map-ministry-grid">
            {ministries.map(m => (
              <div key={m.id} className="map-ministry-card">
                <h4>{m.display_name}</h4>
                {m.abbreviation && <span className="map-ministry-abbr">{m.abbreviation}</span>}
                <div className="map-ministry-details">
                  {m.address && <div className="map-panel-row"><span><HiOutlineLocationMarker /></span><span>{m.address}</span></div>}
                  {m.phone && <div className="map-panel-row"><span><HiOutlinePhone /></span><span>{m.phone}</span></div>}
                  {m.email && <div className="map-panel-row"><span><HiOutlineMail /></span><span><a href={`mailto:${m.email}`}>{m.email}</a></span></div>}
                  {m.website && <div className="map-panel-row"><span><HiOutlineGlobe /></span><span><a href={m.website} target="_blank" rel="noopener noreferrer">{m.website}</a></span></div>}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
