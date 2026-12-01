'use client';

import { useAdminAuth } from '@/hooks/use-admin-auth';
import { Loader2 } from 'lucide-react';
import AdminGate from '@/components/admin-gate';
import AdminDashboard from '@/components/admin-dashboard';

export default function AdminPage() {
  const { authed, ready } = useAdminAuth();

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!authed) {
    return <AdminGate />;
  }

  return <AdminDashboard />;
}
