import React from 'react';
import ReactDOM from 'react-dom/client';
import { Provider } from 'react-redux';
import store from './redux/store';
import App from './App';
import './index.css';

// Advanced ResizeObserver error suppression
const origErrorFn = window.console.error;
window.console.error = (...args) => {
  if (args[0] && typeof args[0] === 'string' && 
      (args[0].includes('ResizeObserver loop') || 
       args[0].includes('ResizeObserver was unable'))) {
    // Suppress all ResizeObserver related errors
    return;
  }
  origErrorFn(...args);
};

// Add global error handler for preventing React error boundary from catching ResizeObserver errors
window.addEventListener('error', (event) => {
  if (event.message && (
      event.message.includes('ResizeObserver loop') || 
      event.message.includes('ResizeObserver was unable'))) {
    event.preventDefault();
    event.stopPropagation();
    return false;
  }
}, true);

// Patch React's error overlay in development mode
if (process.env.NODE_ENV === 'development') {
  const originalConsoleError = console.error;
  console.error = (...args) => {
    if (args.join('').includes('ResizeObserver')) {
      return; // Completely suppress ResizeObserver errors in console
    }
    originalConsoleError(...args);
  };
  
  // Patch React Error Overlay
  if (window.__REACT_ERROR_OVERLAY__) {
    window.__REACT_ERROR_OVERLAY__.handleRuntimeError = (error) => {
      if (error && error.message && error.message.includes('ResizeObserver')) {
        return; // Prevent error overlay from showing ResizeObserver errors
      }
      // Call original handler for other errors
      window.__REACT_ERROR_OVERLAY__.__originalHandleRuntimeError(error);
    };
    
    // Store original for later
    if (!window.__REACT_ERROR_OVERLAY__.__originalHandleRuntimeError) {
      window.__REACT_ERROR_OVERLAY__.__originalHandleRuntimeError = 
        window.__REACT_ERROR_OVERLAY__.handleRuntimeError;
    }
  }
}

// Create a custom error boundary component
class ResizeObserverErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error) {
    // Filter out ResizeObserver errors, but catch others
    if (error.message && error.message.includes('ResizeObserver')) {
      return { hasError: false }; // Don't treat ResizeObserver errors as real errors
    }
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    // Ignore ResizeObserver errors, log others
    if (!(error.message && error.message.includes('ResizeObserver'))) {
      console.error('Error caught by boundary:', error, errorInfo);
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: 20 }}>
          <h2>Something went wrong.</h2>
          <button onClick={() => this.setState({ hasError: false })}>Try again</button>
        </div>
      );
    }
    return this.props.children;
  }
}

// Create root for React 18
const root = ReactDOM.createRoot(document.getElementById('root'));

// Render app with Redux Provider and custom error boundary
root.render(
  <React.StrictMode>
    <ResizeObserverErrorBoundary>
      <Provider store={store}>
        <App />
      </Provider>
    </ResizeObserverErrorBoundary>
  </React.StrictMode>
); 