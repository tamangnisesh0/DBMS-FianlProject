import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected interface error occurred.',
    };
  }

  componentDidCatch(error, info) {
    console.error('[OceanWatch UI ErrorBoundary]', error, info);
  }

  handleReload = () => {
    this.setState({ hasError: false, errorMessage: '' });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <section className="ow-section ow-section-paper">
          <div className="ow-container">
            <div className="ow-state-box is-error" role="alert">
              <AlertTriangle size={26} strokeWidth={1.7} className="ow-state-icon-error" />
              <p className="ow-state-kicker">Interface Recovery</p>
              <h1 className="ow-state-title">Something went wrong rendering this module</h1>
              <p className="ow-state-text">{this.state.errorMessage}</p>
              <button type="button" className="ow-btn ow-btn-primary" onClick={this.handleReload}>
                <RefreshCw size={14} />
                <span>Reload Ocean Watch</span>
              </button>
            </div>
          </div>
        </section>
      );
    }

    return this.props.children;
  }
}
