import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useNotifications, useToast } from '@/context';
import { FiInfo, FiCheckCircle, FiAlertTriangle, FiXCircle } from 'react-icons/fi';

export default function NotificationsPage() {
  const { notifications, isLoading: loading, markRead, markAllRead, removeNotification } = useNotifications();
  const [filter, setFilter] = useState<'all' | 'unread' | 'read'>('all');
  const { addToast } = useToast();

  const filtered = useMemo(() => {
    if (filter === 'unread') return notifications.filter(n => !n.is_read);
    if (filter === 'read') return notifications.filter(n => n.is_read);
    return notifications;
  }, [notifications, filter]);

  const unreadCount = notifications.filter(n => !n.is_read).length;

  const handleMarkRead = async (id: string) => {
    await markRead(id);
  };

  const handleMarkAllRead = async () => {
    await markAllRead();
    addToast('success', 'Toutes les notifications marquées comme lues.');
  };

  const handleRemove = async (id: string) => {
    await removeNotification(id);
    addToast('success', 'Notification supprimée.');
  };

  const typeIcon = (type: string) => {
    switch (type) {
      case 'info':
        return <FiInfo />;
      case 'success':
        return <FiCheckCircle />;
      case 'warning':
        return <FiAlertTriangle />;
      case 'error':
        return <FiXCircle />;
      default:
        return 'ℹ️';
    }
  };

  if (loading) return <div className="page"><div className="loader"><div className="spinner" /><p>Chargement des notifications...</p></div></div>;

  return (
    <div className="page notifications-page">
      <div className="section-header">
        <h1>Notifications</h1>
        {unreadCount > 0 && (
          <button className="btn btn-sm btn-primary" onClick={handleMarkAllRead}>
            Tout marquer comme lu
          </button>
        )}
      </div>

      <div className="history-filters">
        {(['all', 'unread', 'read'] as const).map(f => (
          <button key={f} className={`tab ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)}>
            {f === 'all' ? `Toutes (${notifications.length})` : f === 'unread' ? `Non lues (${unreadCount})` : `Lues (${notifications.length - unreadCount})`}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <p>Aucune notification.</p>
          <Link to="/" className="btn btn-primary">Retour à l'accueil</Link>
        </div>
      ) : (
        <div className="notifications-list">
          {filtered.map(n => (
            <div key={n.id} className={`notification-card ${n.is_read ? 'read' : 'unread'}`}>
              <div className="notification-icon">{typeIcon(n.notification_type)}</div>
              <div className="notification-content">
                <div className="notification-header">
                  <strong>{n.title}</strong>
                  <span className="notification-date">{new Date(n.created_at).toLocaleDateString('fr-FR')}</span>
                </div>
                <p>{n.message}</p>
                {n.demarche && <Link to={`/demarches/${n.demarche}`} className="notification-link">Voir la démarche →</Link>}
                {n.predossier && <Link to={`/predossiers/${n.predossier}`} className="notification-link">Voir le pré-dossier →</Link>}
              </div>
              <div className="notification-actions">
                {!n.is_read && (
                  <button className="btn btn-sm btn-secondary" onClick={() => handleMarkRead(n.id)}>Lu</button>
                )}
                <button className="btn btn-sm btn-danger" onClick={() => handleRemove(n.id)}>×</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
