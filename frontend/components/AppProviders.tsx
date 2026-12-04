"use client";

import { ReactNode, useState } from "react";
import { BaseProvider } from "baseui";
import { Client as StyletronClient, Server as StyletronServer } from "styletron-engine-atomic";
import { Provider as StyletronProvider } from "styletron-react";
import QueryProviders from "@/components/QueryProviders";
import { habiTrackTheme } from "@/lib/theme";

export default function AppProviders({ children }: { children: ReactNode }) {
  const [engine] = useState(() =>
    typeof document === "undefined" ? new StyletronServer() : new StyletronClient(),
  );

  return (
    <StyletronProvider value={engine}>
      <BaseProvider theme={habiTrackTheme}>
        <QueryProviders>{children}</QueryProviders>
      </BaseProvider>
    </StyletronProvider>
  );
}
