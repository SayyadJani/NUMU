'use client';

import { CoreCsPanel } from '@/components/panels/CoreCsPanel';
import { useAdminNotify } from '@/components/layout/AdminShell';

export default function CoreCsPage() {
  const notify = useAdminNotify();
  return <CoreCsPanel onNotify={notify} />;
}
