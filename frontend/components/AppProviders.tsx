"use client";

import { ComponentType, ReactNode, useEffect, useState } from "react";
import QueryProviders from "@/components/QueryProviders";

export default function AppProviders({ children }: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false);
  const [engine, setEngine] = useState<unknown>(null);
  const [baseProvider, setBaseProvider] = useState<unknown>(null);
  const [styletronProvider, setStyletronProvider] = useState<unknown>(null);
  const [theme, setTheme] = useState<unknown>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadUiRuntime() {
      const [{ BaseProvider }, { Client: Styletron }, { Provider }, { habiTrackTheme }] =
        await Promise.all([
          import("baseui"),
          import("styletron-engine-atomic"),
          import("styletron-react"),
          import("@/lib/theme"),
        ]);

      if (cancelled) return;

      setBaseProvider(() => BaseProvider);
      setStyletronProvider(() => Provider);
      setTheme(habiTrackTheme);
      setEngine(new Styletron());
      setMounted(true);
    }

    loadUiRuntime();

    return () => {
      cancelled = true;
    };
  }, []);

  if (!mounted || !engine || !baseProvider || !styletronProvider || !theme) {
    return <QueryProviders>{children}</QueryProviders>;
  }

  const BaseProvider = baseProvider as ComponentType<{ children: ReactNode; theme: unknown }>;
  const StyletronProvider = styletronProvider as ComponentType<{ children: ReactNode; value: unknown }>;

  return (
    <StyletronProvider value={engine}>
      <BaseProvider theme={theme}>
        <QueryProviders>{children}</QueryProviders>
      </BaseProvider>
    </StyletronProvider>
  );
}
