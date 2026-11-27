'use client';

import React from 'react';
import { ServerErrorScreen } from '@numu/ui';

export default function WebNotFoundPage() {
  return (
    <ServerErrorScreen
      appName="NUMU Web"
      title="Page Not Found (404)"
      subtitle="The page or resource you requested does not exist or has been moved."
      errorCode="404_NOT_FOUND"
      homeHref="/dashboard"
    />
  );
}
