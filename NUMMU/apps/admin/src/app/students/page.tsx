'use client';

import { StudentsPanel } from '@/components/panels/StudentsPanel';
import { useAdminNotify } from '@/components/layout/AdminShell';

export default function StudentsPage() {
  const notify = useAdminNotify();
  return <StudentsPanel onNotify={notify} />;
}
