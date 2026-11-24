'use client';

import { BatchesPanel } from '@/components/panels/BatchesPanel';
import { useAdminNotify } from '@/components/layout/AdminShell';

export default function BatchesPage() {
  const notify = useAdminNotify();
  return <BatchesPanel onNotify={notify} />;
}
