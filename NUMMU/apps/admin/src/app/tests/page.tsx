'use client';

import { TestsPanel } from '@/components/panels/TestsPanel';
import { useAdminNotify } from '@/components/layout/AdminShell';

export default function TestsPage() {
  const notify = useAdminNotify();
  return <TestsPanel onNotify={notify} />;
}
