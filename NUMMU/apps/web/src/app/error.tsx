'use client';

import React from 'react';
import { ServerErrorScreen } from '@numu/ui';

export default function WebErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ServerErrorScreen
      appName="NUMU Web"
      title="Unable to Connect to Server"
      subtitle="The NUMU server or database encountered an unexpected interruption. Please retry or wait a few seconds while the service recovers."
      errorCode={error?.digest || 'SERVER_ERROR'}
      errorMessage={error?.message}
      homeHref="/dashboard"
      onRetry={() => reset()}
    />
  );
}
