import { createContext, useContext } from 'react';

export const NotificationContext = createContext(null);

export default function useNotification() {
  return useContext(NotificationContext);
}
