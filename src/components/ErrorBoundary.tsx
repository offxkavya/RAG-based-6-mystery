import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred in the virtual lab.'
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('ChemLab AI ErrorBoundary caught an error:', error, info.componentStack);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
            background: 'var(--bg-main)',
            color: 'var(--text-primary)'
          }}
        >
          <div
            className="glass-panel"
            style={{
              maxWidth: '440px',
              width: '100%',
              padding: '28px',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '12px',
              borderColor: 'var(--danger-border)'
            }}
          >
            <AlertTriangle size={32} style={{ color: 'var(--danger)' }} />
            <h1 style={{ fontSize: '18px', fontWeight: 600 }}>Lab Session Interrupted</h1>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              {this.state.message}
            </p>
            <button onClick={this.handleReload} className="btn-primary" style={{ marginTop: '6px' }}>
              <RotateCcw size={15} /> Reload Virtual Lab
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
