'use client';

import React from 'react';
import { ServerErrorScreen } from '@numu/ui';

export default function WebGlobalErrorPage({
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
          appName="NUMU Web"
          title="Critical Server Connection Error"
          subtitle="We could not establish a connection to the NUMU application server."
          errorCode={error?.digest || '503_CRITICAL'}
          errorMessage={error?.message}
          homeHref="/"
          onRetry={() => reset()}
        />
      </body>
    </html>
  );
}
