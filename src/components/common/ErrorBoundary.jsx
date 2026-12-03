import { Component } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError() {
    return {
      hasError: true,
      message: 'Something went wrong while rendering this view.',
    };
  }

  componentDidCatch(error) {
    // Keep internal stack trace out of UI; log only in dev
    if (import.meta.env.DEV) {
      console.error('ErrorBoundary caught:', error);
    }
  }

  handleReset = () => {
    this.setState({ hasError: false, message: '' });
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="auth-page">
          <div className="auth-card" style={{ textAlign: 'center' }}>
            <AlertTriangle size={40} color="#dc2626" style={{ marginBottom: 12 }} />
            <h2 style={{ marginBottom: 8 }}>Unexpected Application Error</h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 20 }}>
              {this.state.message}
            </p>
            <button type="button" className="btn btn-primary" onClick={this.handleReset}>
              <RotateCcw size={16} /> Return to Home
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
