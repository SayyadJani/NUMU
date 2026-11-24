'use client';

import { TopicsPanel } from '@/components/panels/TopicsPanel';
import { useAdminNotify } from '@/components/layout/AdminShell';

export default function TopicsPage() {
  const notify = useAdminNotify();
  return <TopicsPanel onNotify={notify} />;
}
