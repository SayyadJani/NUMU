'use client';

import { QuestionsPanel } from '@/components/panels/QuestionsPanel';
import { useAdminNotify } from '@/components/layout/AdminShell';

export default function QuestionsPage() {
  const notify = useAdminNotify();
  return <QuestionsPanel onNotify={notify} />;
}
