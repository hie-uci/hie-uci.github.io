'use client';

import { Component, type ReactNode } from 'react';

interface ContainedProps {
  children: ReactNode;
  /** Shown in place of the part that failed; nothing by default. */
  fallback?: ReactNode;
  onFail?: () => void;
}

/** Keeps the page standing when one of its moving parts fails: a file that did not load, a shader that does not compile. */
export default class Contained extends Component<ContainedProps, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error) {
    console.error('A part of the page failed and was left out:', error);
    this.props.onFail?.();
  }

  render() {
    return this.state.failed ? (this.props.fallback ?? null) : this.props.children;
  }
}
