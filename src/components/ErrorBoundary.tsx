import { Component, type ReactNode } from 'react';

/** Shows a way out if a screen breaks. React only supports this as a class. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false };

  static getDerivedStateFromError() {
    return { broken: true };
  }

  render() {
    if (!this.state.broken) return this.props.children;
    return (
      <main className="page">
        <header className="page-head"><h1>This screen stopped working</h1></header>
        <p className="lead">Your data is still saved. Reload to try again. If it keeps happening, save a backup from Settings.</p>
        <button className="button" onClick={() => location.reload()}>Reload</button>
      </main>
    );
  }
}
