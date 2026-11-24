'use client';

import { NotificationsPanel } from '@/components/panels/NotificationsPanel';
import { useAdminNotify } from '@/components/layout/AdminShell';

export default function NotificationsPage() {
  const notify = useAdminNotify();
  return <NotificationsPanel onNotify={notify} />;
}
