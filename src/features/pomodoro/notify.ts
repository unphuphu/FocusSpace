/** Thin, never-throwing wrapper around the Notification API. */

export type NotifyPermission = NotificationPermission | 'unsupported';

function api(): typeof Notification | null {
  return typeof globalThis.Notification === 'function' ? globalThis.Notification : null;
}

export function notificationPermission(): NotifyPermission {
  return api()?.permission ?? 'unsupported';
}

/** Ask for permission; resolves to the resulting state. */
export async function requestNotificationPermission(): Promise<NotifyPermission> {
  const N = api();
  if (!N) return 'unsupported';
  if (N.permission !== 'default') return N.permission;
  try {
    return await N.requestPermission();
  } catch {
    return N.permission;
  }
}

/** Show a notification if supported and granted. Returns whether one was shown. */
export function showNotification(title: string, body: string): boolean {
  const N = api();
  if (!N || N.permission !== 'granted') return false;
  try {
    new N(title, { body, tag: 'focusspace-timer', icon: '/icons/icon-192.png' });
    return true;
  } catch {
    // e.g. Android Chrome requires ServiceWorkerRegistration.showNotification
    return false;
  }
}
