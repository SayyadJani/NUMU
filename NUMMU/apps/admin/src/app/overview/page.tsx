'use client';

import { useRouter } from 'next/navigation';
import { OverviewPanel } from '@/components/panels/OverviewPanel';
import { useAdminNotify } from '@/components/layout/AdminShell';
import { getAdminRoute } from '@/components/layout/admin-nav-config';

export default function OverviewPage() {
  const router = useRouter();
  const notify = useAdminNotify();

  return (
    <OverviewPanel
      onNavigate={(tab) => router.push(getAdminRoute(tab))}
      onNotify={notify}
    />
  );
}
