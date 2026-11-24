'use client';

import { DsaHubPanel } from '@/components/panels/DsaHubPanel';
import { useAdminNotify } from '@/components/layout/AdminShell';

export default function DsaHubPage() {
  const notify = useAdminNotify();
  return <DsaHubPanel onNotify={notify} />;
}
