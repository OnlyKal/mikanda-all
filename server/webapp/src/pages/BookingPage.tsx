import React, { useEffect, useState, useMemo } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  settingsService,
  type Partner,
  type ServiceBooking,
  type ServiceBookingPayload,
} from '@/services/settings';
import { demarcheService, type DemarcheListItem } from '@/services/demarches';
import { useToast, useLanguage } from '@/context';
import { FiClock, FiCheckCircle, FiAward, FiXCircle } from 'react-icons/fi';
import { FaCalendarAlt, FaPlus, FaClipboardList, FaMapMarkerAlt, FaPhone, FaRegClock } from 'react-icons/fa';
import Badge from '@/components/common/Badge';

const STATUS_COLORS: Record<string, string> = {
  pending: '#f59e0b',
  confirmed: '#10b981',
  completed: '#3b82f6',
  cancelled: '#ef4444',
};

const STATUS_ICONS: Record<string, any> = {
  pending: FiClock,
  confirmed: FiCheckCircle,
  completed: FiAward,
  cancelled: FiXCircle,
};

export default function BookingPage() {
  const [searchParams] = useSearchParams();
  const preselectedPartner = searchParams.get('partner') || '';
  const { addToast } = useToast();
  const { t, language } = useLanguage();
  const dateLocale = language === 'fr' ? 'fr-FR' : language === 'en' ? 'en-US' : language === 'sw' ? 'sw-KE' : 'fr-FR';

  // ── Data ──
  const [partners, setPartners] = useState<Partner[]>([]);
  const [bookings, setBookings] = useState<ServiceBooking[]>([]);
  const [demarches, setDemarches] = useState<DemarcheListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // ── Form ──
  const [form, setForm] = useState<ServiceBookingPayload>({
    partner: preselectedPartner,
    service_type: '',
    scheduled_date: '',
    scheduled_time: '',
    description: '',
    notes: '',
  });

  // ── Tab ──
  const [tab, setTab] = useState<'form' | 'history'>(preselectedPartner ? 'form' : 'history');

  useEffect(() => {
    Promise.all([
      settingsService.getPartners().then(({ data }) => {
        const list = Array.isArray(data) ? data : [];
        setPartners(list);
      }),
      settingsService.getBookings().then(({ data }) => {
        const list = Array.isArray(data) ? data : [];
        setBookings(list);
      }),
      demarcheService.getDemarches().then(({ data }) => {
        const list = Array.isArray(data) ? data : data.results ?? [];
        setDemarches(list);
      }),
    ])
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  // Selected partner details
  const selectedPartner = useMemo(
    () => partners.find(p => String(p.id) === String(form.partner)),
    [partners, form.partner],
  );

  // Services from selected partner
  const partnerServices = useMemo(
    () => selectedPartner?.services_list ?? [],
    [selectedPartner],
  );

  // Today's date for min
  const today = new Date().toISOString().split('T')[0];

  function updateForm(field: string, value: string | number) {
    setForm(prev => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.partner || !form.service_type || !form.scheduled_date || !form.scheduled_time) {
      addToast('error', t('booking.toast.requiredFields'));
      return;
    }
    setSubmitting(true);
    try {
      const payload: ServiceBookingPayload = {
        partner: form.partner,
        service_type: form.service_type,
        scheduled_date: form.scheduled_date,
        scheduled_time: form.scheduled_time,
      };
      if (form.description) payload.description = form.description;
      if (form.notes) payload.notes = form.notes;
      if (form.demarche) payload.demarche = form.demarche;

      const { data } = await settingsService.createBooking(payload);
      setBookings(prev => [data, ...prev]);
      setForm({ partner: '', service_type: '', scheduled_date: '', scheduled_time: '', description: '', notes: '' });
      setTab('history');
      addToast('success', t('booking.toast.created', { ref: data.reference_code }));
    } catch {
      addToast('error', t('booking.toast.error'));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCancel(id: string) {
    try {
      const { data } = await settingsService.cancelBooking(id);
      setBookings(prev => prev.map(b => (b.id === id ? data : b)));
      addToast('info', t('booking.toast.cancelled'));
    } catch {
      addToast('error', t('booking.toast.cancelError'));
    }
  }

  if (loading) {
    return (
      <div className="page-loading">
        <div className="spinner" />
        <p>{t('common.loading')}</p>
      </div>
    );
  }

  return (
    <div className="booking-page">
      <div className="booking-header">
        <h1 className="icon-heading">{(FaCalendarAlt as any)({ className: "icon-heading__icon" })} {t('booking.title')}</h1>
        <p>{t('booking.subtitle')}</p>
      </div>

      {/* Tabs */}
      <div className="booking-tabs">
        <button className={`booking-tab ${tab === 'form' ? 'active' : ''}`} onClick={() => setTab('form')}>
          {(FaPlus as any)({ className: "icon-left" })} {t('booking.tabs.new')}
        </button>
        <button className={`booking-tab ${tab === 'history' ? 'active' : ''}`} onClick={() => setTab('history')}>
          {(FaClipboardList as any)({ className: "icon-left" })} {t('booking.tabs.history', { count: bookings.length })}
        </button>
      </div>

      {/* ═══ Form ═══ */}
      {tab === 'form' && (
        <form className="booking-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label>{t('booking.form.partner')} *</label>
            <select value={form.partner} onChange={e => updateForm('partner', e.target.value)} required>
              <option value="">{t('booking.form.selectPartner')}</option>
              {partners.map(p => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.category_display}) {p.is_verified ? (FiCheckCircle as any)({ className: "icon-verified" }) : ''}
                </option>
              ))}
            </select>
          </div>

          {selectedPartner && (
            <div className="booking-partner-preview">
              <strong>{selectedPartner.name}</strong>
              {selectedPartner.address && <span>{(FaMapMarkerAlt as any)({ className: "icon-left" })} {selectedPartner.address}</span>}
              {selectedPartner.phone && <span>{(FaPhone as any)({ className: "icon-left" })} {selectedPartner.phone}</span>}
            </div>
          )}

          <div className="form-group">
            <label>{t('booking.form.serviceType')} *</label>
            {partnerServices.length > 0 ? (
              <select value={form.service_type} onChange={e => updateForm('service_type', e.target.value)} required>
                <option value="">{t('booking.form.selectService')}</option>
                {partnerServices.map((s, i) => (
                  <option key={i} value={s}>{s}</option>
                ))}
                <option value="autre">{t('booking.form.other')}</option>
              </select>
            ) : (
              <input
                type="text"
                placeholder={t('booking.form.servicePlaceholder')}
                value={form.service_type}
                onChange={e => updateForm('service_type', e.target.value)}
                required
              />
            )}
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>{t('booking.form.date')} *</label>
              <input
                type="date"
                value={form.scheduled_date}
                min={today}
                onChange={e => updateForm('scheduled_date', e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label>{t('booking.form.time')} *</label>
              <input
                type="time"
                value={form.scheduled_time}
                onChange={e => updateForm('scheduled_time', e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label>{t('booking.form.linkedProcedure')}</label>
            <select value={form.demarche || ''} onChange={e => updateForm('demarche', Number(e.target.value) || 0)}>
              <option value="">{t('booking.form.none')}</option>
              {demarches.map(d => (
                <option key={d.id} value={d.id}>{d.display_title}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>{t('booking.form.description')}</label>
            <textarea
              rows={3}
              placeholder={t('booking.form.descriptionPlaceholder')}
              value={form.description}
              onChange={e => updateForm('description', e.target.value)}
            />
          </div>

          <div className="form-group">
            <label>{t('booking.form.notes')}</label>
            <textarea
              rows={2}
              placeholder={t('booking.form.notesPlaceholder')}
              value={form.notes}
              onChange={e => updateForm('notes', e.target.value)}
            />
          </div>

          <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
            {submitting ? t('booking.form.submitting') : <>{(FaCalendarAlt as any)({ className: "icon-left" })}{t('booking.form.submit')}</>}
          </button>
        </form>
      )}

      {/* ═══ History ═══ */}
      {tab === 'history' && (
        <div className="booking-history">
          {bookings.length === 0 ? (
            <div className="booking-empty">
              <p>{t('booking.empty')}</p>
              <button className="btn btn-primary" onClick={() => setTab('form')}>
                {(FaPlus as any)({ className: "icon-left" })}{t('booking.createBooking')}
              </button>
            </div>
          ) : (
            bookings.map(b => (
              <div key={b.id} className="booking-card">
                <div className="booking-card-header">
                  <span
                    className="booking-status"
                    style={{ color: STATUS_COLORS[b.status] }}
                  >
                    <Badge icon={STATUS_ICONS[b.status]}>{b.status_display}</Badge>
                  </span>
                  <span className="booking-ref">{t('booking.ref')}: {b.reference_code}</span>
                </div>
                <div className="booking-card-body">
                  <h3>{b.partner_name}</h3>
                  <p className="booking-service">{b.service_type}</p>
                  {b.demarche_title && (
                    <Link to={`/demarches/${b.demarche}`} className="booking-demarche-link">
                      {(FaClipboardList as any)({ className: "icon-left" })}{b.demarche_title}
                    </Link>
                  )}
                  <div className="booking-datetime">
                    <span>{(FaCalendarAlt as any)({ className: "icon-left" })}{new Date(b.scheduled_date).toLocaleDateString(dateLocale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>
                    <span>{(FaRegClock as any)({ className: "icon-left" })}{b.scheduled_time}</span>
                  </div>
                  {b.description && <p className="booking-desc">{b.description}</p>}
                </div>
                <div className="booking-card-footer">
                  <small>{t('booking.createdOn')} {new Date(b.created_at).toLocaleDateString(dateLocale)}</small>
                  {b.status === 'pending' && (
                    <button className="btn btn-sm btn-danger" onClick={() => handleCancel(b.id)}>
                      {t('common.cancel')}
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
