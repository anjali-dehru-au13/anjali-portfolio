import { Component } from 'react';
import type { ReactNode } from 'react';

export class DemoBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed)
      return (
        <div className="empty-state" role="alert">
          <h3>This demo could not open.</h3>
          <p>Reload to try again. Saved workspace records will remain in this browser.</p>
          <button className="button primary" onClick={() => location.reload()}>
            Reload portfolio
          </button>
        </div>
      );
    return this.props.children;
  }
}
