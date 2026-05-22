import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FiAlignLeft,
  FiBriefcase,
  FiGlobe,
  FiImage,
  FiMail,
  FiMapPin,
  FiPhone,
  FiSave,
  FiUpload,
  FiX,
} from 'react-icons/fi';
import { HiOutlineOfficeBuilding } from 'react-icons/hi';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context';
import directoryService from '../services/directory';
import type { BusinessCategory, BusinessCreateData } from '../services/directory';
import '../styles/DirectoryPage.css';

const CreateBusinessPage: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { t } = useLanguage();

  const [categories, setCategories] = useState<BusinessCategory[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);

  const [formData, setFormData] = useState<BusinessCreateData>({
    name: '',
    description: '',
    short_description: '',
    category: undefined,
    email: '',
    phone: '',
    website: '',
    address: '',
    city: '',
    facebook: '',
    instagram: '',
    linkedin: '',
    twitter: '',
  });

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: '/directory/create' } });
      return;
    }

    const loadCategories = async (): Promise<void> => {
      try {
        const data = await directoryService.getCategories();
        setCategories(data);
      } catch (err) {
        console.error('Error loading categories:', err);
      }
    };

    loadCategories();
  }, [isAuthenticated, navigate]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ): void => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'category' ? (value ? Number(value) : undefined) : value,
    }));
  };

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLogoFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setLogoPreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const payload: BusinessCreateData = {
        ...formData,
        logo: logoFile ?? undefined,
      };

      const business = await directoryService.createBusiness(payload);
      navigate(`/directory/${business.slug}`);
    } catch (err) {
      console.error('Error creating business:', err);
      if (err && typeof err === 'object' && 'response' in err) {
        const axiosError = err as { response?: { data?: Record<string, string[]> } };
        const errorData = axiosError.response?.data;
        if (errorData) {
          const messages = Object.entries(errorData)
            .map(([field, msgs]) => `${field}: ${msgs.join(', ')}`)
            .join('\n');
          setError(messages);
        } else {
          setError(t('createBusiness.errors.generic'));
        }
      } else {
        setError(t('createBusiness.errors.generic'));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="directory-page">
      <section className="directory-hero create-hero">
        <div className="directory-hero-bg">
          <svg className="hero-pattern" viewBox="0 0 100 100" preserveAspectRatio="none">
            <defs>
              <pattern id="create-grid" width="10" height="10" patternUnits="userSpaceOnUse">
                <path
                  d="M 10 0 L 0 0 0 10"
                  fill="none"
                  stroke="rgba(255,255,255,0.03)"
                  strokeWidth="0.5"
                />
              </pattern>
            </defs>
            <rect width="100" height="100" fill="url(#create-grid)" />
          </svg>
        </div>

        <div className="directory-hero-content">
          <span className="hero-badge">
            <HiOutlineOfficeBuilding /> {t('createBusiness.hero.badge')}
          </span>
          <h1>{t('createBusiness.hero.title')}</h1>
          <p>{t('createBusiness.hero.subtitle')}</p>
        </div>
      </section>

      <section className="directory-listing-section">
        <form onSubmit={handleSubmit} className="create-business-form">
          {error && (
            <div className="form-error">
              <FiX /> {error}
            </div>
          )}

          <div className="form-section">
            <h3>
              <FiImage /> {t('createBusiness.sections.logo')}
            </h3>
            <div className="logo-upload-area">
              <input
                type="file"
                id="logo"
                accept="image/*"
                onChange={handleLogoChange}
                className="hidden-input"
              />
              <label htmlFor="logo" className="logo-upload-label">
                {logoPreview ? (
                  <img src={logoPreview} alt="Logo preview" className="logo-preview" />
                ) : (
                  <div className="logo-placeholder">
                    <FiUpload />
                    <span>{t('createBusiness.logoPlaceholder')}</span>
                  </div>
                )}
              </label>
            </div>
          </div>

          <div className="form-section">
            <h3>
              <HiOutlineOfficeBuilding /> {t('createBusiness.sections.general')}
            </h3>

            <div className="form-group">
              <label htmlFor="name">{t('createBusiness.fields.name')} *</label>
              <input
                type="text"
                id="name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder={t('createBusiness.placeholders.name')}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="category">{t('createBusiness.fields.category')}</label>
              <select
                id="category"
                name="category"
                value={formData.category ?? ''}
                onChange={handleChange}
              >
                <option value="">{t('createBusiness.placeholders.category')}</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.display_name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="short_description">{t('createBusiness.fields.shortDescription')}</label>
              <input
                type="text"
                id="short_description"
                name="short_description"
                value={formData.short_description || ''}
                onChange={handleChange}
                placeholder={t('createBusiness.placeholders.shortDescription')}
                maxLength={200}
              />
            </div>

            <div className="form-group">
              <label htmlFor="description">
                <FiAlignLeft /> {t('createBusiness.fields.description')} *
              </label>
              <textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder={t('createBusiness.placeholders.description')}
                rows={6}
                required
              />
            </div>
          </div>

          <div className="form-section">
            <h3>
              <FiPhone /> {t('createBusiness.sections.contact')}
            </h3>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="phone">
                  <FiPhone /> {t('createBusiness.fields.phone')}
                </label>
                <input
                  type="tel"
                  id="phone"
                  name="phone"
                  value={formData.phone || ''}
                  onChange={handleChange}
                  placeholder={t('createBusiness.placeholders.phone')}
                />
              </div>

              <div className="form-group">
                <label htmlFor="email">
                  <FiMail /> {t('createBusiness.fields.email')}
                </label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email || ''}
                  onChange={handleChange}
                  placeholder={t('createBusiness.placeholders.email')}
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="website">
                <FiGlobe /> {t('createBusiness.fields.website')}
              </label>
              <input
                type="url"
                id="website"
                name="website"
                value={formData.website || ''}
                onChange={handleChange}
                placeholder={t('createBusiness.placeholders.website')}
              />
            </div>
          </div>

          <div className="form-section">
            <h3>
              <FiMapPin /> {t('createBusiness.sections.location')}
            </h3>

            <div className="form-group">
              <label htmlFor="address">{t('createBusiness.fields.address')}</label>
              <input
                type="text"
                id="address"
                name="address"
                value={formData.address || ''}
                onChange={handleChange}
                placeholder={t('createBusiness.placeholders.address')}
              />
            </div>

            <div className="form-group">
              <label htmlFor="city">{t('createBusiness.fields.city')}</label>
              <input
                type="text"
                id="city"
                name="city"
                value={formData.city || ''}
                onChange={handleChange}
                placeholder={t('createBusiness.placeholders.city')}
              />
            </div>
          </div>

          <div className="form-section">
            <h3>
              <FiBriefcase /> {t('createBusiness.sections.social')}
            </h3>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="facebook">{t('createBusiness.fields.facebook')}</label>
                <input
                  type="url"
                  id="facebook"
                  name="facebook"
                  value={formData.facebook || ''}
                  onChange={handleChange}
                  placeholder={t('createBusiness.placeholders.facebook')}
                />
              </div>

              <div className="form-group">
                <label htmlFor="instagram">{t('createBusiness.fields.instagram')}</label>
                <input
                  type="url"
                  id="instagram"
                  name="instagram"
                  value={formData.instagram || ''}
                  onChange={handleChange}
                  placeholder={t('createBusiness.placeholders.instagram')}
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="linkedin">{t('createBusiness.fields.linkedin')}</label>
                <input
                  type="url"
                  id="linkedin"
                  name="linkedin"
                  value={formData.linkedin || ''}
                  onChange={handleChange}
                  placeholder={t('createBusiness.placeholders.linkedin')}
                />
              </div>

              <div className="form-group">
                <label htmlFor="twitter">{t('createBusiness.fields.twitter')}</label>
                <input
                  type="url"
                  id="twitter"
                  name="twitter"
                  value={formData.twitter || ''}
                  onChange={handleChange}
                  placeholder={t('createBusiness.placeholders.twitter')}
                />
              </div>
            </div>
          </div>

          <div className="form-actions">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => navigate('/directory')}
              disabled={loading}
            >
              <FiX /> {t('common.cancel')}
            </button>
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? (
                <>{t('createBusiness.actions.creating')}</>
              ) : (
                <>
                  <FiSave /> {t('createBusiness.actions.create')}
                </>
              )}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
};

export default CreateBusinessPage;
