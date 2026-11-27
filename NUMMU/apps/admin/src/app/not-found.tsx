'use client';

import React from 'react';
import { ServerErrorScreen } from '@numu/ui';

export default function AdminNotFoundPage() {
  return (
    <ServerErrorScreen
      appName="NUMU Admin"
      title="Admin Route Not Found (404)"
      subtitle="The requested admin console module does not exist."
      errorCode="404_NOT_FOUND"
      homeHref="/overview"
    />
  );
}
