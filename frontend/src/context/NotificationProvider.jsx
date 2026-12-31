import { useState, useEffect, useCallback, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import useAuth from '../hooks/useAuth';
import { NotificationContext } from '../hooks/useNotification';
import { fetchNotificationsHistory, markRead } from '../services/notification.service';

export default function NotificationProvider({ children }) {
  const { role, user } = useAuth();
  // Remount only the inbox state when the signed-in account changes.
  return <Inbox key={role + ':' + user?.id} role={role}>{children}</Inbox>;
}

function Inbox({ role, children }) {
  const { pathname } = useLocation();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const pending = useRef(false);
  const inInbox = pathname.endsWith('/notifications');
  const refresh = useCallback(async (silent = false) => {
    if (pending.current || !['STAFF', 'STUDENT'].includes(role)) return;
    pending.current = true;
    if (!silent) setLoading(true);
    try {
      const result = await fetchNotificationsHistory(role);
      setNotifications(result.data);
    } catch {
      if (!silent) toast.error('Could not load notifications.');
    } finally {
      pending.current = false;
      setLoading(false);
    }
  }, [role]);

  useEffect(() => {
    if (!['STAFF','STUDENT'].includes(role)) return;
    const sync = () => { if (!document.hidden) refresh(true); };
    const initial = setTimeout(() => refresh(), 0);
    const interval = setInterval(sync, 45000);
    document.addEventListener('visibilitychange', sync);
    return () => {
      clearTimeout(initial);
      clearInterval(interval);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [role, refresh]);

  const unread = notifications.filter(n => !n.isRead);
  const through = unread.reduce((id,n) => Math.max(id,n.id),0);
  const clearUnread = useCallback(async () => {
    if (!through) return;
    try {
      await markRead(role, through);
      setNotifications(items => items.map(n => n.id <= through ? {...n, isRead:true} : n));
    } catch { /* The next refresh will retry while the inbox is open. */ }
  }, [role, through]);
  useEffect(() => {
    if (!inInbox || !through) return;
    const mark = setTimeout(clearUnread, 0);
    return () => clearTimeout(mark);
  }, [inInbox, through, clearUnread, notifications]);

  return <NotificationContext.Provider value={{
    role, notifications, unreadCount:unread.length, loading, refresh:() => refresh(), clearUnread
  }}>{children}</NotificationContext.Provider>;
}
