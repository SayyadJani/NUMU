'use client';

import { SystemDesignPanel } from '@/components/panels/SystemDesignPanel';
import { useAdminNotify } from '@/components/layout/AdminShell';

export default function SystemDesignPage() {
  const notify = useAdminNotify();
  return <SystemDesignPanel onNotify={notify} />;
}
