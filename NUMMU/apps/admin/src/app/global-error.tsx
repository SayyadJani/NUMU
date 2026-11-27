'use client';

import React from 'react';
import { ServerErrorScreen } from '@numu/ui';

export default function AdminGlobalErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body>
        <ServerErrorScreen
          appName="NUMU Admin"
          title="Critical Admin Server Error"
          subtitle="The NUMU Admin Console lost connection to the backend server."
          errorCode={error?.digest || '503_ADMIN_OFFLINE'}
          errorMessage={error?.message}
          homeHref="/overview"
          onRetry={() => reset()}
        />
      </body>
    </html>
  );
}
