'use client';

import { SubmissionsPanel } from '@/components/panels/SubmissionsPanel';
import { useAdminNotify } from '@/components/layout/AdminShell';

export default function SubmissionsPage() {
  const notify = useAdminNotify();
  return <SubmissionsPanel onNotify={notify} />;
}
