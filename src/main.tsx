import { Component, type ErrorInfo, type ReactNode, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/geist';
import './styles/tokens.css';
import './styles/motion.css';
import './styles/app.css';
import { App } from './App';

class ErrorBoundary extends Component<
  { children: ReactNode },
  { error: Error | null }
> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('zDownloader render error:', error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div
          style={{
            padding: 'var(--space-8)',
            color: 'var(--danger)',
            fontFamily: 'var(--font-mono)',
          }}
        >
          <h2>Render Error</h2>
          <pre>{this.state.error.stack || this.state.error.message}</pre>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>
);
