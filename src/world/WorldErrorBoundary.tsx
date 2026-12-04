"use client";

import { Component, type ReactNode } from "react";
import { useWorldStore } from "../state/worldStore";

export class WorldErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    window.__mwReady = false;
    useWorldStore.setState({ status: "failed", progress: 0 });
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}
