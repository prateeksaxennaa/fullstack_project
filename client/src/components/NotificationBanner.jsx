import { useSocket } from '../context/SocketContext';

export default function NotificationBanner() {
  const { notification, dismissNotification } = useSocket();

  if (!notification) return null;

  return (
    <div
      className={`notification-banner ${
        notification.type === 'success' ? 'alert-success' : 'notification-info'
      }`}
      role="status"
    >
      <span>{notification.text}</span>
      <button
        type="button"
        className="btn btn-secondary btn-sm"
        onClick={dismissNotification}
      >
        Dismiss
      </button>
    </div>
  );
}
