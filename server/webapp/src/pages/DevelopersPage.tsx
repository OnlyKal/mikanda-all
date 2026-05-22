import { useState } from 'react';
import { 
  FiCopy, FiCheck, FiRefreshCw, FiTrash2, FiKey, 
  FiBook, FiZap, FiLock, FiServer, FiChevronDown,
  FiChevronRight, FiAlertCircle, FiShield
} from 'react-icons/fi';
import { HiOutlineDocumentText } from 'react-icons/hi';
import { useAuth, useLanguage } from '@/context';
import { Link } from 'react-router-dom';
import api from '@/services/api';
import '../styles/DevelopersPage.css';

interface ApiEndpoint {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  path: string;
  description: string;
  auth: boolean;
  headers?: { name: string; value: string; required: boolean }[];
  params?: { name: string; type: string; required: boolean; description: string }[];
  requestBody?: object;
  responseExample?: object;
}

interface ApiSection {
  id: string;
  title: string;
  icon: React.ReactNode;
  description: string;
  baseUrl: string;
  endpoints: ApiEndpoint[];
}

const DevelopersPage: React.FC = () => {
  const { t } = useLanguage();
  const { isAuthenticated } = useAuth();
  
  const [apiToken, setApiToken] = useState<string | null>(null);
  const [tokenLoading, setTokenLoading] = useState(false);
  const [tokenError, setTokenError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(['quickstart']));
  const [expandedEndpoints, setExpandedEndpoints] = useState<Set<string>>(new Set());
  const [activeTab, setActiveTab] = useState<'docs' | 'token'>('docs');

  // API Sections Definition
  const apiSections: ApiSection[] = [
    {
      id: 'auth',
      title: t('developers.sections.auth.title'),
      icon: <FiLock />,
      description: t('developers.sections.auth.description'),
      baseUrl: '/api/v1/users',
      endpoints: [
        {
          method: 'POST',
          path: '/token/',
          description: t('developers.endpoints.login'),
          auth: false,
          headers: [
            { name: 'Content-Type', value: 'application/json', required: true }
          ],
          requestBody: { 
            email: 'user@example.com', 
            password: 'yourpassword' 
          },
          responseExample: { 
            access: 'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJ0b2tlbl90eXBlIjoiYWNjZXNzIiwiZXhwIjoxNzA0MDY3MjAwfQ...', 
            refresh: 'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJ0b2tlbl90eXBlIjoicmVmcmVzaCIsImV4cCI6MTcwNDY3MjAwMH0...'
          }
        },
        {
          method: 'POST',
          path: '/token/refresh/',
          description: t('developers.endpoints.refreshToken'),
          auth: false,
          headers: [
            { name: 'Content-Type', value: 'application/json', required: true }
          ],
          requestBody: { 
            refresh: 'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJ0b2tlbl90eXBlIjoicmVmcmVzaCJ9...' 
          },
          responseExample: { 
            access: 'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJ0b2tlbl90eXBlIjoiYWNjZXNzIiwibmV3Ijp0cnVlfQ...'
          }
        },
        {
          method: 'POST',
          path: '/register/',
          description: t('developers.endpoints.register'),
          auth: false,
          headers: [
            { name: 'Content-Type', value: 'application/json', required: true }
          ],
          requestBody: { 
            email: 'newuser@example.com', 
            password: 'securePassword123!', 
            first_name: 'John', 
            last_name: 'Doe',
            phone: '+243862020954'
          },
          responseExample: { 
            id: 42, 
            email: 'newuser@example.com', 
            first_name: 'John', 
            last_name: 'Doe',
            phone: '+243812345678',
            is_active: true,
            created_at: '2024-01-15T10:30:00Z'
          }
        },
        {
          method: 'GET',
          path: '/profile/',
          description: t('developers.endpoints.getProfile'),
          auth: true,
          headers: [
            { name: 'Authorization', value: 'Bearer <access_token>', required: true }
          ],
          responseExample: { 
            id: 1, 
            email: 'user@example.com', 
            first_name: 'John', 
            last_name: 'Doe', 
            phone: '+243812345678',
            avatar: '/media/avatars/user_1.jpg',
            is_active: true,
            created_at: '2024-01-01T00:00:00Z',
            updated_at: '2024-01-15T12:00:00Z'
          }
        },
        {
          method: 'PUT',
          path: '/profile/',
          description: t('developers.endpoints.updateProfile'),
          auth: true,
          headers: [
            { name: 'Authorization', value: 'Bearer <access_token>', required: true },
            { name: 'Content-Type', value: 'application/json', required: true }
          ],
          requestBody: { 
            first_name: 'John', 
            last_name: 'Smith', 
            phone: '+243899999999' 
          },
          responseExample: { 
            id: 1, 
            email: 'user@example.com', 
            first_name: 'John', 
            last_name: 'Smith',
            phone: '+243899999999',
            updated_at: '2024-01-16T09:00:00Z'
          }
        }
      ]
    },
    {
      id: 'demarches',
      title: t('developers.sections.demarches.title'),
      icon: <FiBook />,
      description: t('developers.sections.demarches.description'),
      baseUrl: '/api/v1',
      endpoints: [
        {
          method: 'GET',
          path: '/categories/',
          description: t('developers.endpoints.listCategories'),
          auth: false,
          headers: [
            { name: 'Accept', value: 'application/json', required: false }
          ],
          responseExample: {
            count: 8,
            results: [
              { id: 1, name: 'Documents civils', slug: 'documents-civils', icon: 'FiFileText', image: '/media/categories/civil.jpg', demarches_count: 15 },
              { id: 2, name: 'Affaires & Commerce', slug: 'affaires-commerce', icon: 'FiBriefcase', image: '/media/categories/business.jpg', demarches_count: 12 }
            ]
          }
        },
        {
          method: 'GET',
          path: '/categories/{id}/',
          description: t('developers.endpoints.getCategory'),
          auth: false,
          headers: [
            { name: 'Accept', value: 'application/json', required: false }
          ],
          params: [{ name: 'id', type: 'integer', required: true, description: 'Category ID' }],
          responseExample: { 
            id: 1, 
            name: 'Documents civils', 
            slug: 'documents-civils',
            icon: 'FiFileText',
            description: 'Tous les documents relatifs à l\'état civil',
            image: '/media/categories/civil.jpg',
            demarches_count: 15,
            demarches: [
              { id: 1, title: 'Carte d\'identité', slug: 'carte-identite' },
              { id: 2, title: 'Acte de naissance', slug: 'acte-naissance' }
            ]
          }
        },
        {
          method: 'GET',
          path: '/demarches/',
          description: t('developers.endpoints.listDemarches'),
          auth: false,
          headers: [
            { name: 'Accept', value: 'application/json', required: false }
          ],
          params: [
            { name: 'category', type: 'integer', required: false, description: 'Filter by category ID' },
            { name: 'search', type: 'string', required: false, description: 'Search in title/description' },
            { name: 'page', type: 'integer', required: false, description: 'Page number for pagination' }
          ],
          responseExample: {
            count: 45,
            next: '/api/v1/demarches/?page=2',
            previous: null,
            results: [
              { id: 1, title: 'Carte d\'identité', slug: 'carte-identite', category: { id: 1, name: 'Documents civils' }, steps_count: 5, estimated_duration: '2-3 semaines' },
              { id: 2, title: 'Passeport', slug: 'passeport', category: { id: 1, name: 'Documents civils' }, steps_count: 7, estimated_duration: '4-6 semaines' }
            ]
          }
        },
        {
          method: 'GET',
          path: '/demarches/{id}/',
          description: t('developers.endpoints.getDemarche'),
          auth: false,
          headers: [
            { name: 'Accept', value: 'application/json', required: false }
          ],
          params: [{ name: 'id', type: 'integer', required: true, description: 'Demarche ID' }],
          responseExample: { 
            id: 1, 
            title: 'Carte d\'identité',
            slug: 'carte-identite',
            description: 'Procédure pour obtenir une carte d\'identité nationale',
            category: { id: 1, name: 'Documents civils' },
            estimated_duration: '2-3 semaines',
            estimated_cost: '25 USD',
            steps: [
              { order: 1, title: 'Rassembler les documents', description: '...' },
              { order: 2, title: 'Se rendre à la commune', description: '...' }
            ],
            required_documents: [
              { id: 1, name: 'Acte de naissance', description: 'Original ou copie certifiée' },
              { id: 2, name: 'Photos d\'identité', description: '4 photos format passeport' }
            ],
            locations: [
              { id: 1, name: 'Commune de Kinshasa', address: '...', phone: '...' }
            ]
          }
        },
        {
          method: 'GET',
          path: '/history/',
          description: t('developers.endpoints.getHistory'),
          auth: true,
          headers: [
            { name: 'Authorization', value: 'Bearer <access_token>', required: true }
          ],
          responseExample: {
            count: 3,
            results: [
              { id: 1, demarche: { id: 1, title: 'Carte d\'identité' }, status: 'in_progress', progress: 60, current_step: 3, started_at: '2024-01-01T00:00:00Z', updated_at: '2024-01-10T00:00:00Z' },
              { id: 2, demarche: { id: 5, title: 'Passeport' }, status: 'completed', progress: 100, current_step: 7, started_at: '2023-10-01T00:00:00Z', completed_at: '2023-11-15T00:00:00Z' }
            ]
          }
        },
        {
          method: 'POST',
          path: '/history/',
          description: t('developers.endpoints.startDemarche'),
          auth: true,
          headers: [
            { name: 'Authorization', value: 'Bearer <access_token>', required: true },
            { name: 'Content-Type', value: 'application/json', required: true }
          ],
          requestBody: { 
            demarche: 1 
          },
          responseExample: { 
            id: 5, 
            demarche: { id: 1, title: 'Carte d\'identité' },
            status: 'in_progress', 
            progress: 0,
            current_step: 1,
            started_at: '2024-01-16T10:00:00Z'
          }
        }
      ]
    },
    {
      id: 'documents',
      title: t('developers.sections.documents.title'),
      icon: <FiServer />,
      description: t('developers.sections.documents.description'),
      baseUrl: '/api/v1/documents',
      endpoints: [
        {
          method: 'GET',
          path: '/',
          description: t('developers.endpoints.listDocuments'),
          auth: true,
          headers: [
            { name: 'Authorization', value: 'Bearer <access_token>', required: true }
          ],
          params: [
            { name: 'type', type: 'string', required: false, description: 'Filter by document type (identity, certificate, other)' },
            { name: 'demarche_id', type: 'integer', required: false, description: 'Filter by associated demarche' }
          ],
          responseExample: {
            count: 3,
            results: [
              { id: 1, name: 'Passeport', type: 'identity', file: '/media/documents/passport_123.pdf', file_size: 245760, mime_type: 'application/pdf', uploaded_at: '2024-01-01T00:00:00Z' },
              { id: 2, name: 'Acte de naissance', type: 'certificate', file: '/media/documents/birth_456.pdf', file_size: 128000, mime_type: 'application/pdf', uploaded_at: '2024-01-05T00:00:00Z' }
            ]
          }
        },
        {
          method: 'POST',
          path: '/',
          description: t('developers.endpoints.uploadDocument'),
          auth: true,
          headers: [
            { name: 'Authorization', value: 'Bearer <access_token>', required: true },
            { name: 'Content-Type', value: 'multipart/form-data', required: true }
          ],
          requestBody: { 
            name: 'Mon passeport', 
            type: 'identity', 
            file: '(binary file data)',
            demarche_id: 1
          },
          responseExample: { 
            id: 1, 
            name: 'Mon passeport', 
            type: 'identity', 
            file: '/media/documents/passport_user1_abc123.pdf',
            file_size: 245760,
            mime_type: 'application/pdf',
            created_at: '2024-01-16T10:30:00Z'
          }
        },
        {
          method: 'DELETE',
          path: '/{id}/',
          description: t('developers.endpoints.deleteDocument'),
          auth: true,
          headers: [
            { name: 'Authorization', value: 'Bearer <access_token>', required: true }
          ],
          params: [{ name: 'id', type: 'integer', required: true, description: 'Document ID' }],
          responseExample: {
            success: true,
            message: 'Document deleted successfully'
          }
        }
      ]
    },
    {
      id: 'predossiers',
      title: t('developers.sections.predossiers.title'),
      icon: <FiServer />,
      description: t('developers.sections.predossiers.description'),
      baseUrl: '/api/v1/predossiers',
      endpoints: [
        {
          method: 'GET',
          path: '/',
          description: t('developers.endpoints.listPredossiers'),
          auth: true,
          headers: [
            { name: 'Authorization', value: 'Bearer <access_token>', required: true }
          ],
          responseExample: {
            count: 2,
            results: [
              { 
                id: 1, 
                demarche: { id: 1, title: 'Carte d\'identité' }, 
                status: 'pending', 
                documents: [
                  { id: 1, name: 'Acte de naissance', status: 'validated' },
                  { id: 2, name: 'Photos', status: 'pending' }
                ],
                progress: 50,
                created_at: '2024-01-01T00:00:00Z',
                updated_at: '2024-01-15T00:00:00Z'
              }
            ]
          }
        },
        {
          method: 'POST',
          path: '/',
          description: t('developers.endpoints.createPredossier'),
          auth: true,
          headers: [
            { name: 'Authorization', value: 'Bearer <access_token>', required: true },
            { name: 'Content-Type', value: 'application/json', required: true }
          ],
          requestBody: { 
            demarche: 1, 
            notes: 'Demande urgente pour voyage'
          },
          responseExample: { 
            id: 5, 
            demarche: { id: 1, title: 'Carte d\'identité' },
            status: 'pending',
            documents: [],
            progress: 0,
            created_at: '2024-01-16T11:00:00Z'
          }
        },
        {
          method: 'POST',
          path: '/{id}/documents/',
          description: t('developers.endpoints.addPredossierDoc'),
          auth: true,
          headers: [
            { name: 'Authorization', value: 'Bearer <access_token>', required: true },
            { name: 'Content-Type', value: 'application/json', required: true }
          ],
          params: [{ name: 'id', type: 'integer', required: true, description: 'Predossier ID' }],
          requestBody: { 
            document: 1, 
            step: 1,
            notes: 'Document original'
          },
          responseExample: {
            id: 1,
            predossier: 5,
            document: { id: 1, name: 'Acte de naissance', file: '/media/documents/...' },
            step: 1,
            status: 'pending',
            added_at: '2024-01-16T11:05:00Z'
          }
        }
      ]
    },
    {
      id: 'directory',
      title: t('developers.sections.directory.title'),
      icon: <FiServer />,
      description: t('developers.sections.directory.description'),
      baseUrl: '/api/v1/directory',
      endpoints: [
        {
          method: 'GET',
          path: '/categories/',
          description: t('developers.endpoints.listBusinessCategories'),
          auth: false,
          headers: [
            { name: 'Accept', value: 'application/json', required: false }
          ],
          responseExample: {
            count: 5,
            results: [
              { id: 1, name: 'Commerce & Distribution', slug: 'commerce-distribution', icon: 'FiShoppingCart', businesses_count: 25 },
              { id: 2, name: 'Services Financiers', slug: 'services-financiers', icon: 'FiDollarSign', businesses_count: 18 },
              { id: 3, name: 'Santé & Bien-être', slug: 'sante-bien-etre', icon: 'FiHeart', businesses_count: 32 }
            ]
          }
        },
        {
          method: 'GET',
          path: '/businesses/',
          description: t('developers.endpoints.listBusinesses'),
          auth: false,
          headers: [
            { name: 'Accept', value: 'application/json', required: false }
          ],
          params: [
            { name: 'category', type: 'string', required: false, description: 'Filter by category slug' },
            { name: 'search', type: 'string', required: false, description: 'Search in name/description' },
            { name: 'featured', type: 'boolean', required: false, description: 'Filter featured only' },
            { name: 'page', type: 'integer', required: false, description: 'Page number for pagination' }
          ],
          responseExample: {
            count: 75,
            next: '/api/v1/directory/businesses/?page=2',
            previous: null,
            results: [
              { 
                id: 1, 
                name: 'Entreprise XYZ', 
                slug: 'entreprise-xyz', 
                category: { id: 1, name: 'Commerce & Distribution' },
                logo: '/media/businesses/xyz_logo.png',
                is_featured: true,
                rating: 4.5,
                reviews_count: 28
              },
              { 
                id: 2, 
                name: 'Banque ABC', 
                slug: 'banque-abc', 
                category: { id: 2, name: 'Services Financiers' },
                logo: '/media/businesses/abc_logo.png',
                is_featured: true,
                rating: 4.2,
                reviews_count: 156
              }
            ]
          }
        },
        {
          method: 'GET',
          path: '/businesses/{slug}/',
          description: t('developers.endpoints.getBusiness'),
          auth: false,
          headers: [
            { name: 'Accept', value: 'application/json', required: false }
          ],
          params: [{ name: 'slug', type: 'string', required: true, description: 'Business slug' }],
          responseExample: { 
            id: 1, 
            name: 'Entreprise XYZ',
            slug: 'entreprise-xyz',
            description: 'Leader dans la distribution de produits électroniques en RDC.',
            category: { id: 1, name: 'Commerce & Distribution' },
            logo: '/media/businesses/xyz_logo.png',
            cover_image: '/media/businesses/xyz_cover.jpg',
            email: 'contact@entreprise-xyz.cd',
            phone: '+243 999 123 456',
            website: 'https://entreprise-xyz.cd',
            address: '123 Avenue du Commerce, Kinshasa',
            latitude: -4.4419,
            longitude: 15.2663,
            opening_hours: {
              monday: '08:00-18:00',
              tuesday: '08:00-18:00',
              saturday: '09:00-14:00',
              sunday: 'Fermé'
            },
            is_featured: true,
            rating: 4.5,
            reviews_count: 28,
            posts: [
              { id: 1, title: 'Nouvelle collection', excerpt: '...', image: '/media/posts/...' }
            ],
            created_at: '2023-06-01T00:00:00Z'
          }
        },
        {
          method: 'POST',
          path: '/businesses/',
          description: t('developers.endpoints.createBusiness'),
          auth: true,
          headers: [
            { name: 'Authorization', value: 'Bearer <access_token>', required: true },
            { name: 'Content-Type', value: 'application/json', required: true }
          ],
          requestBody: { 
            name: 'My Business', 
            category: 1, 
            description: 'Description de mon entreprise', 
            email: 'contact@mybusiness.cd', 
            phone: '+243 999 000 000',
            address: 'Avenue X, Kinshasa',
            website: 'https://mybusiness.cd'
          },
          responseExample: {
            id: 76,
            name: 'My Business',
            slug: 'my-business',
            category: { id: 1, name: 'Commerce & Distribution' },
            description: 'Description de mon entreprise',
            email: 'contact@mybusiness.cd',
            phone: '+243 999 000 000',
            address: 'Avenue X, Kinshasa',
            website: 'https://mybusiness.cd',
            is_featured: false,
            is_verified: false,
            created_at: '2024-01-16T12:00:00Z'
          }
        }
      ]
    },
    {
      id: 'notifications',
      title: t('developers.sections.notifications.title'),
      icon: <FiServer />,
      description: t('developers.sections.notifications.description'),
      baseUrl: '/api/v1/notifications',
      endpoints: [
        {
          method: 'GET',
          path: '/',
          description: t('developers.endpoints.listNotifications'),
          auth: true,
          headers: [
            { name: 'Authorization', value: 'Bearer <access_token>', required: true }
          ],
          params: [
            { name: 'is_read', type: 'boolean', required: false, description: 'Filter by read status' },
            { name: 'type', type: 'string', required: false, description: 'Filter by notification type' }
          ],
          responseExample: {
            count: 5,
            unread_count: 3,
            results: [
              { 
                id: 1, 
                type: 'info', 
                title: 'Bienvenue sur MIKANDA', 
                message: 'Votre compte a été créé avec succès. Découvrez nos services !', 
                is_read: true, 
                created_at: '2024-01-10T10:00:00Z'
              },
              { 
                id: 2, 
                type: 'success', 
                title: 'Document validé', 
                message: 'Votre acte de naissance a été validé par l\'administration.', 
                is_read: false, 
                created_at: '2024-01-15T14:30:00Z'
              },
              { 
                id: 3, 
                type: 'warning', 
                title: 'Action requise', 
                message: 'Veuillez compléter votre dossier pour la carte d\'identité.', 
                is_read: false, 
                created_at: '2024-01-16T09:00:00Z'
              }
            ]
          }
        },
        {
          method: 'POST',
          path: '/{id}/read/',
          description: t('developers.endpoints.markNotificationRead'),
          auth: true,
          headers: [
            { name: 'Authorization', value: 'Bearer <access_token>', required: true }
          ],
          params: [{ name: 'id', type: 'integer', required: true, description: 'Notification ID' }],
          responseExample: {
            id: 2,
            type: 'success',
            title: 'Document validé',
            message: 'Votre acte de naissance a été validé par l\'administration.',
            is_read: true,
            read_at: '2024-01-16T12:30:00Z'
          }
        },
        {
          method: 'POST',
          path: '/read-all/',
          description: t('developers.endpoints.markAllRead'),
          auth: true,
          headers: [
            { name: 'Authorization', value: 'Bearer <access_token>', required: true }
          ],
          responseExample: {
            success: true,
            marked_count: 3,
            message: '3 notifications marked as read'
          }
        }
      ]
    }
  ];

  const toggleSection = (sectionId: string) => {
    setExpandedSections(prev => {
      const next = new Set(prev);
      if (next.has(sectionId)) {
        next.delete(sectionId);
      } else {
        next.add(sectionId);
      }
      return next;
    });
  };

  const toggleEndpoint = (endpointKey: string) => {
    setExpandedEndpoints(prev => {
      const next = new Set(prev);
      if (next.has(endpointKey)) {
        next.delete(endpointKey);
      } else {
        next.add(endpointKey);
      }
      return next;
    });
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const generateToken = async () => {
    if (!isAuthenticated) return;
    
    setTokenLoading(true);
    setTokenError(null);
    
    try {
      const response = await api.post('/users/api-token/');
      setApiToken(response.data.token);
    } catch (err: any) {
      setTokenError(err.response?.data?.detail || t('developers.token.errorGenerate'));
    } finally {
      setTokenLoading(false);
    }
  };

  const revokeToken = async () => {
    if (!isAuthenticated || !apiToken) return;
    
    setTokenLoading(true);
    setTokenError(null);
    
    try {
      await api.delete('/users/api-token/');
      setApiToken(null);
    } catch (err: any) {
      setTokenError(err.response?.data?.detail || t('developers.token.errorRevoke'));
    } finally {
      setTokenLoading(false);
    }
  };

  const getMethodColor = (method: string) => {
    switch (method) {
      case 'GET': return 'method-get';
      case 'POST': return 'method-post';
      case 'PUT': case 'PATCH': return 'method-put';
      case 'DELETE': return 'method-delete';
      default: return '';
    }
  };

  const formatJson = (obj: object) => JSON.stringify(obj, null, 2);

  return (
    <div className="developers-page">
      {/* Hero */}
      <section className="demarches-hero">
        <div className="demarches-hero-decor" aria-hidden="true">
          <span className="lp-float-doc lp-float-1"><HiOutlineDocumentText /></span>
          <span className="lp-float-doc lp-float-2"><HiOutlineDocumentText /></span>
          <span className="lp-float-doc lp-float-3"><HiOutlineDocumentText /></span>
          <span className="lp-float-doc lp-float-4"><HiOutlineDocumentText /></span>
          <span className="lp-float-doc lp-float-5"><HiOutlineDocumentText /></span>
          <span className="lp-float-doc lp-float-6"><HiOutlineDocumentText /></span>
        </div>
        <div className="demarches-hero-content">
          <h1>{t('developers.title')}</h1>
          <p className="demarches-hero-sub">
            {t('developers.subtitle')}
          </p>
        </div>
      </section>

      {/* Main Content */}
      <div className="dev-container">
        {/* Navigation Tabs */}
        <div className="dev-tabs">
          <button 
            className={`dev-tab ${activeTab === 'docs' ? 'active' : ''}`}
            onClick={() => setActiveTab('docs')}
          >
            <FiBook /> {t('developers.tabs.documentation')}
          </button>
          <button 
            className={`dev-tab ${activeTab === 'token' ? 'active' : ''}`}
            onClick={() => setActiveTab('token')}
          >
            <FiKey /> {t('developers.tabs.apiToken')}
          </button>
        </div>

        {activeTab === 'docs' ? (
          <div className="dev-content">
            {/* Quick Start Guide */}
            <section className="dev-section dev-quickstart">
              <div 
                className="dev-section-header"
                onClick={() => toggleSection('quickstart')}
              >
                <div className="dev-section-title">
                  <div className="dev-section-icon"><FiZap /></div>
                  <h2>{t('developers.quickstart.title')}</h2>
                </div>
                {expandedSections.has('quickstart') ? <FiChevronDown /> : <FiChevronRight />}
              </div>
              
              {expandedSections.has('quickstart') && (
                <div className="dev-section-content">
                  <div className="dev-quickstart-grid">
                    <div className="dev-quickstart-step">
                      <div className="dev-step-number">1</div>
                      <h3>{t('developers.quickstart.step1Title')}</h3>
                      <p>{t('developers.quickstart.step1Desc')}</p>
                      <div className="dev-code-block">
                        <div className="dev-code-header">
                          <span>Base URL</span>
                          <button onClick={() => copyToClipboard('https://api.mikanda.cd/api/v1')}>
                            {copied ? <FiCheck /> : <FiCopy />}
                          </button>
                        </div>
                        <pre><code>https://api.mikanda.cd/api/v1</code></pre>
                      </div>
                    </div>
                    
                    <div className="dev-quickstart-step">
                      <div className="dev-step-number">2</div>
                      <h3>{t('developers.quickstart.step2Title')}</h3>
                      <p>{t('developers.quickstart.step2Desc')}</p>
                      <div className="dev-code-block">
                        <div className="dev-code-header">
                          <span>cURL</span>
                          <button onClick={() => copyToClipboard(`curl -X POST https://api.mikanda.cd/api/v1/users/token/ \\
  -H "Content-Type: application/json" \\
  -d '{"email": "you@example.com", "password": "yourpassword"}'`)}>
                            {copied ? <FiCheck /> : <FiCopy />}
                          </button>
                        </div>
                        <pre><code>{`curl -X POST /api/v1/users/token/ \\
  -H "Content-Type: application/json" \\
  -d '{"email": "...", "password": "..."}'`}</code></pre>
                      </div>
                    </div>
                    
                    <div className="dev-quickstart-step">
                      <div className="dev-step-number">3</div>
                      <h3>{t('developers.quickstart.step3Title')}</h3>
                      <p>{t('developers.quickstart.step3Desc')}</p>
                      <div className="dev-code-block">
                        <div className="dev-code-header">
                          <span>Header</span>
                          <button onClick={() => copyToClipboard('Authorization: Bearer YOUR_ACCESS_TOKEN')}>
                            {copied ? <FiCheck /> : <FiCopy />}
                          </button>
                        </div>
                        <pre><code>Authorization: Bearer YOUR_ACCESS_TOKEN</code></pre>
                      </div>
                    </div>
                    
                    <div className="dev-quickstart-step">
                      <div className="dev-step-number">4</div>
                      <h3>{t('developers.quickstart.step4Title')}</h3>
                      <p>{t('developers.quickstart.step4Desc')}</p>
                      <div className="dev-code-block">
                        <div className="dev-code-header">
                          <span>cURL</span>
                        </div>
                        <pre><code>{`curl -X GET /api/v1/demarches/ \\
  -H "Authorization: Bearer eyJ0eXAi..."`}</code></pre>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </section>

            {/* API Sections */}
            {apiSections.map((section) => (
              <section key={section.id} className="dev-section">
                <div 
                  className="dev-section-header"
                  onClick={() => toggleSection(section.id)}
                >
                  <div className="dev-section-title">
                    <div className="dev-section-icon">{section.icon}</div>
                    <div>
                      <h2>{section.title}</h2>
                      <span className="dev-section-base">{section.baseUrl}</span>
                    </div>
                  </div>
                  {expandedSections.has(section.id) ? <FiChevronDown /> : <FiChevronRight />}
                </div>
                
                {expandedSections.has(section.id) && (
                  <div className="dev-section-content">
                    <p className="dev-section-desc">{section.description}</p>
                    
                    <div className="dev-endpoints">
                      {section.endpoints.map((endpoint, idx) => {
                        const endpointKey = `${section.id}-${idx}`;
                        const isExpanded = expandedEndpoints.has(endpointKey);
                        
                        return (
                          <div key={idx} className={`dev-endpoint ${isExpanded ? 'expanded' : ''}`}>
                            <div 
                              className="dev-endpoint-header"
                              onClick={() => toggleEndpoint(endpointKey)}
                            >
                              <div className="dev-endpoint-method-path">
                                <span className={`dev-method ${getMethodColor(endpoint.method)}`}>
                                  {endpoint.method}
                                </span>
                                <span className="dev-path">{section.baseUrl}{endpoint.path}</span>
                                {endpoint.auth && (
                                  <span className="dev-auth-badge">
                                    <FiLock size={12} /> Auth
                                  </span>
                                )}
                              </div>
                              <div className="dev-endpoint-desc-toggle">
                                <span className="dev-endpoint-desc">{endpoint.description}</span>
                                {isExpanded ? <FiChevronDown /> : <FiChevronRight />}
                              </div>
                            </div>
                            
                            {isExpanded && (
                              <div className="dev-endpoint-details">
                                {/* Headers Section */}
                                {endpoint.headers && endpoint.headers.length > 0 && (
                                  <div className="dev-headers">
                                    <h4>{t('developers.headers')}</h4>
                                    <table className="dev-params-table">
                                      <thead>
                                        <tr>
                                          <th>{t('developers.headerName')}</th>
                                          <th>{t('developers.headerValue')}</th>
                                          <th>{t('developers.paramRequired')}</th>
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {endpoint.headers.map((header, hIdx) => (
                                          <tr key={hIdx}>
                                            <td><code>{header.name}</code></td>
                                            <td><code className="dev-header-value">{header.value}</code></td>
                                            <td>{header.required ? <span className="dev-required">Yes</span> : <span className="dev-optional">No</span>}</td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                )}

                                {/* Parameters Section */}
                                {endpoint.params && endpoint.params.length > 0 && (
                                  <div className="dev-params">
                                    <h4>{t('developers.parameters')}</h4>
                                    <table className="dev-params-table">
                                      <thead>
                                        <tr>
                                          <th>{t('developers.paramName')}</th>
                                          <th>{t('developers.paramType')}</th>
                                          <th>{t('developers.paramRequired')}</th>
                                          <th>{t('developers.paramDescription')}</th>
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {endpoint.params.map((param, pIdx) => (
                                          <tr key={pIdx}>
                                            <td><code>{param.name}</code></td>
                                            <td><span className="dev-type">{param.type}</span></td>
                                            <td>{param.required ? <span className="dev-required">Yes</span> : <span className="dev-optional">No</span>}</td>
                                            <td>{param.description}</td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                )}
                                
                                {/* Request Body Section */}
                                {endpoint.requestBody && (
                                  <div className="dev-request">
                                    <h4>{t('developers.requestBody')}</h4>
                                    <div className="dev-code-block">
                                      <div className="dev-code-header">
                                        <span>JSON</span>
                                        <button onClick={() => copyToClipboard(formatJson(endpoint.requestBody!))}>
                                          <FiCopy />
                                        </button>
                                      </div>
                                      <pre><code>{formatJson(endpoint.requestBody)}</code></pre>
                                    </div>
                                  </div>
                                )}
                                
                                {/* Response Example Section */}
                                {endpoint.responseExample && (
                                  <div className="dev-response">
                                    <h4>{t('developers.responseExample')}</h4>
                                    <div className="dev-code-block">
                                      <div className="dev-code-header">
                                        <span>JSON Response</span>
                                        <button onClick={() => copyToClipboard(formatJson(endpoint.responseExample!))}>
                                          <FiCopy />
                                        </button>
                                      </div>
                                      <pre><code>{formatJson(endpoint.responseExample)}</code></pre>
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </section>
            ))}

            {/* Error Codes */}
            <section className="dev-section">
              <div 
                className="dev-section-header"
                onClick={() => toggleSection('errors')}
              >
                <div className="dev-section-title">
                  <div className="dev-section-icon"><FiAlertCircle /></div>
                  <h2>{t('developers.errorCodes.title')}</h2>
                </div>
                {expandedSections.has('errors') ? <FiChevronDown /> : <FiChevronRight />}
              </div>
              
              {expandedSections.has('errors') && (
                <div className="dev-section-content">
                  <table className="dev-errors-table">
                    <thead>
                      <tr>
                        <th>Code</th>
                        <th>Status</th>
                        <th>Description</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td><code>200</code></td>
                        <td>OK</td>
                        <td>{t('developers.errorCodes.200')}</td>
                      </tr>
                      <tr>
                        <td><code>201</code></td>
                        <td>Created</td>
                        <td>{t('developers.errorCodes.201')}</td>
                      </tr>
                      <tr>
                        <td><code>400</code></td>
                        <td>Bad Request</td>
                        <td>{t('developers.errorCodes.400')}</td>
                      </tr>
                      <tr>
                        <td><code>401</code></td>
                        <td>Unauthorized</td>
                        <td>{t('developers.errorCodes.401')}</td>
                      </tr>
                      <tr>
                        <td><code>403</code></td>
                        <td>Forbidden</td>
                        <td>{t('developers.errorCodes.403')}</td>
                      </tr>
                      <tr>
                        <td><code>404</code></td>
                        <td>Not Found</td>
                        <td>{t('developers.errorCodes.404')}</td>
                      </tr>
                      <tr>
                        <td><code>429</code></td>
                        <td>Too Many Requests</td>
                        <td>{t('developers.errorCodes.429')}</td>
                      </tr>
                      <tr>
                        <td><code>500</code></td>
                        <td>Server Error</td>
                        <td>{t('developers.errorCodes.500')}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        ) : (
          /* Token Management Tab */
          <div className="dev-content">
            <div className="dev-token-section">
              <div className="dev-token-header">
                <div className="dev-token-icon">
                  <FiKey />
                </div>
                <div className="dev-token-info">
                  <h2>{t('developers.token.title')}</h2>
                  <p>{t('developers.token.description')}</p>
                </div>
              </div>

              {!isAuthenticated ? (
                <div className="dev-token-login-prompt">
                  <FiLock size={48} />
                  <h3>{t('developers.token.loginRequired')}</h3>
                  <p>{t('developers.token.loginDescription')}</p>
                  <Link to="/login" className="dev-btn dev-btn-primary">
                    {t('nav.login')}
                  </Link>
                </div>
              ) : (
                <div className="dev-token-manager">
                  {tokenError && (
                    <div className="dev-token-error">
                      <FiAlertCircle />
                      <span>{tokenError}</span>
                    </div>
                  )}

                  {apiToken ? (
                    <div className="dev-token-display">
                      <div className="dev-token-label">{t('developers.token.yourToken')}</div>
                      <div className="dev-token-value">
                        <code>{apiToken}</code>
                        <button 
                          className="dev-token-copy"
                          onClick={() => copyToClipboard(apiToken)}
                          title={t('developers.token.copy')}
                        >
                          {copied ? <FiCheck /> : <FiCopy />}
                        </button>
                      </div>
                      
                      <div className="dev-token-actions">
                        <button 
                          className="dev-btn dev-btn-secondary"
                          onClick={generateToken}
                          disabled={tokenLoading}
                        >
                          <FiRefreshCw className={tokenLoading ? 'spinning' : ''} />
                          {t('developers.token.regenerate')}
                        </button>
                        <button 
                          className="dev-btn dev-btn-danger"
                          onClick={revokeToken}
                          disabled={tokenLoading}
                        >
                          <FiTrash2 />
                          {t('developers.token.revoke')}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="dev-token-generate">
                      <p>{t('developers.token.noToken')}</p>
                      <button 
                        className="dev-btn dev-btn-primary"
                        onClick={generateToken}
                        disabled={tokenLoading}
                      >
                        {tokenLoading ? (
                          <FiRefreshCw className="spinning" />
                        ) : (
                          <FiKey />
                        )}
                        {t('developers.token.generate')}
                      </button>
                    </div>
                  )}

                  <div className="dev-token-usage">
                    <h3>{t('developers.token.usageTitle')}</h3>
                    <div className="dev-code-block">
                      <div className="dev-code-header">
                        <span>Header Authorization</span>
                        <button onClick={() => copyToClipboard(`Authorization: Bearer ${apiToken || 'YOUR_TOKEN'}`)}>
                          <FiCopy />
                        </button>
                      </div>
                      <pre><code>Authorization: Bearer {apiToken ? apiToken.substring(0, 20) + '...' : 'YOUR_TOKEN'}</code></pre>
                    </div>
                    
                    <div className="dev-code-block">
                      <div className="dev-code-header">
                        <span>cURL Example</span>
                      </div>
                      <pre><code>{`curl -X GET https://api.mikanda.cd/api/v1/demarches/ \\
  -H "Authorization: Bearer ${apiToken ? apiToken.substring(0, 15) + '...' : 'YOUR_TOKEN'}"`}</code></pre>
                    </div>

                    <div className="dev-token-security">
                      <h4><FiShield /> {t('developers.token.securityTitle')}</h4>
                      <ul>
                        <li>{t('developers.token.securityTip1')}</li>
                        <li>{t('developers.token.securityTip2')}</li>
                        <li>{t('developers.token.securityTip3')}</li>
                        <li>{t('developers.token.securityTip4')}</li>
                      </ul>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default DevelopersPage;
