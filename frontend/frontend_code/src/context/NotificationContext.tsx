import { createContext, useContext, ReactNode } from "react";
import { useUnreadNotificationCount } from "@/modules/notifications/hooks/useNotifications";

interface NotificationContextValue {
  unreadCount: number;
  refetch: () => void;
  isLoading: boolean;
}

const NotificationContext = createContext<NotificationContextValue>({
  unreadCount: 0,
  refetch: () => {},
  isLoading: false,
});

export function NotificationProvider({ children }: { children: ReactNode }) {
  const { data, refetch, isLoading } = useUnreadNotificationCount();

  const unreadCount = (data as any)?.count ?? (data as any)?.unreadCount ?? 0;

  return (
    <NotificationContext.Provider value={{ unreadCount, refetch, isLoading }}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotificationContext() {
  return useContext(NotificationContext);
}
