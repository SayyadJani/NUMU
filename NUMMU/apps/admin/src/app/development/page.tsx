'use client';

import { DevelopmentPanel } from '@/components/panels/DevelopmentPanel';
import { useAdminNotify } from '@/components/layout/AdminShell';

export default function DevelopmentPage() {
  const notify = useAdminNotify();
  return <DevelopmentPanel onNotify={notify} />;
}
