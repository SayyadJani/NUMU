'use client';

import React from 'react';
import { ServerErrorScreen } from '@numu/ui';

export default function AdminErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ServerErrorScreen
      appName="NUMU Admin"
      title="Admin Server Unavailable"
      subtitle="The NUMU Admin Console cannot reach the backend API server (:4000). Automatic health polling is active."
      errorCode={error?.digest || 'ADMIN_SERVER_DOWN'}
      errorMessage={error?.message}
      homeHref="/overview"
      onRetry={() => reset()}
    />
  );
}
