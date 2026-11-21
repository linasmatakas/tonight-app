import React, { useEffect } from 'react';
import { Outlet, useNavigate } from '@tanstack/react-router';
import { AppRoutePath } from '#shared/types';
import { AppShell } from './AppShell';

export function RootLayout(): React.ReactElement {
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}

export function NotFoundRedirect(): React.ReactElement | undefined {
  const navigate = useNavigate();
  useEffect(() => {
    void navigate({ to: AppRoutePath.HOME, search: {}, replace: true });
  }, [navigate]);
  return undefined;
}
