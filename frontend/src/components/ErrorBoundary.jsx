import { Component } from 'react';

export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div style={{ padding: 24, fontFamily: 'system-ui', color: '#fff', background: '#0a0e1a', minHeight: '100vh' }}>
        <h1>Something broke</h1>
        <p>Copy this message and send it to me:</p>
        <pre style={{ whiteSpace: 'pre-wrap', background: '#1b2447', padding: 16, borderRadius: 12 }}>
          {String(this.state.error?.stack || this.state.error)}
        </pre>
      </div>
    );
  }
}