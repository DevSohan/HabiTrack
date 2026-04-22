"use client";

import React, { type ErrorInfo, type ReactNode } from "react";
import { Button, KIND as BUTTON_KIND } from "baseui/button";
import { Notification, KIND as NOTIFICATION_KIND } from "baseui/notification";

interface MapErrorBoundaryProps {
  children: ReactNode;
  mapLabel?: string;
}

interface MapErrorBoundaryState {
  error: Error | null;
  resetCount: number;
}

export default class MapErrorBoundary extends React.Component<
  MapErrorBoundaryProps,
  MapErrorBoundaryState
> {
  state: MapErrorBoundaryState = {
    error: null,
    resetCount: 0,
  };

  static getDerivedStateFromError(error: Error): Partial<MapErrorBoundaryState> {
    return { error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error(`MapErrorBoundary caught an error in ${this.props.mapLabel ?? "map"}`, {
      error,
      errorInfo,
    });
  }

  handleRetry = () => {
    this.setState((current) => ({
      error: null,
      resetCount: current.resetCount + 1,
    }));
  };

  render() {
    if (this.state.error) {
      return (
        <div className="flex h-full min-h-[60vh] items-center justify-center p-4">
          <Notification kind={NOTIFICATION_KIND.negative} closeable={false}>
            <div className="space-y-3">
              <div>
                <div className="font-semibold text-slate-950">
                  {this.props.mapLabel ?? "Map"} failed to render
                </div>
                <div className="text-sm text-slate-700">
                  A runtime error interrupted the map view. Retry to remount it.
                </div>
              </div>
              <Button kind={BUTTON_KIND.secondary} onClick={this.handleRetry}>
                Retry
              </Button>
            </div>
          </Notification>
        </div>
      );
    }

    return <React.Fragment key={this.state.resetCount}>{this.props.children}</React.Fragment>;
  }
}
