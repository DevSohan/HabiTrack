"use client";

import AppProviders from "@/components/AppProviders";
import AppShell from "@/components/AppShell";

export default function AppChrome({ children }: { children: React.ReactNode }) {
  return (
    <AppProviders>
      <AppShell>{children}</AppShell>
    </AppProviders>
  );
}
