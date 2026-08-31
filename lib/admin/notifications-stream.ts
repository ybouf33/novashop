/**
 * Simple in-memory bridge for real-time admin notifications via SSE.
 * In a production multi-instance environment, you'd use Redis Pub/Sub or Pusher.
 */

type NotificationListener = (data: any) => void;

interface NotificationGlobal {
  listeners: NotificationListener[];
}

// Singleton pattern using global to survive HMR and share across API routes in dev
const _global = global as unknown as { __notification_store?: NotificationGlobal };

if (!_global.__notification_store) {
  _global.__notification_store = {
    listeners: []
  };
}

const store = _global.__notification_store;

export function addNotificationListener(listener: NotificationListener) {
  store.listeners.push(listener);
  return () => {
    store.listeners = store.listeners.filter(l => l !== listener);
  };
}

export function notifyAdmin(notification: any) {
  store.listeners.forEach(listener => {
    try {
      listener(notification);
    } catch (err) {
      console.error('Failed to notify listener:', err);
    }
  });
}
