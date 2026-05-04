import React, { useState, useEffect } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { MessageCircle, X, Send, Globe, Zap } from 'lucide-react';
import { auth, signInUser } from './lib/firebase';
import { initializeRevenueCat, checkEntitlements } from './lib/revenuecat';
import Dashboard from './components/Dashboard';

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [subscriptionData, setSubscriptionData] = useState({ isPro: false, isEnterprise: false });
  const [language, setLanguage] = useState('en');
  const [showFeedback, setShowFeedback] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState(null);

  // Initialize auth and RevenueCat
  useEffect(() => {
    let mounted = true;
    
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!mounted) return;
      
      if (user) {
        setUser(user);
        
        // Initialize RevenueCat after auth
        try {
          await initializeRevenueCat(user.uid);
          const entitlements = await checkEntitlements();
          if (mounted) {
            setSubscriptionData(entitlements);
          }
        } catch (e) {
          console.error('RevenueCat setup error:', e);
          if (mounted) {
            setError('Subscription service unavailable');
          }
        }
      } else {
        // Sign in anonymously if no user
        try {
          await signInUser();
        } catch (error) {
          console.error('Anonymous auth failed:', error);
          if (mounted) {
            setError('Authentication failed');
          }
        }
      }
      
      if (mounted) {
        setLoading(false);
      }
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  const handleFeedbackSubmit = () => {
    // In a real app, send to your analytics service
    console.log('Feedback submitted:', feedback);
    setFeedback('');
    setShowFeedback(false);
  };

  const reportError = () => {
    // In a real app, send to error reporting service
    console.log('Error reported:', error);
    setError(null);
  };

  const toggleLanguage = () => {
    setLanguage(lang => lang === 'en' ? 'ja' : 'en');
  };

  if (loading) {
    return (
      <div className="app-loading">
        <div className="loading-glow"></div>
        <div className="loading-content">
          <div className="loading-icon">
            <Zap size={32} />
          </div>
          <div className="loading-text">
            {language === 'en' ? 'Initializing FirmwareFlow...' : 'FirmwareFlowを初期化中...'}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      {/* Background glow effects */}
      <div className="bg-glow bg-glow-top"></div>
      <div className="bg-glow bg-glow-bottom"></div>

      {/* Header */}
      <header className="app-header">
        <div className="header-left">
          <div className="brand">
            <Zap className="brand-icon" size={24} />
            <h1 className="brand-title">FirmwareFlow</h1>
          </div>
          <div className="brand-subtitle">
            {language === 'en' ? 'Industrial IoT Monitoring' : '産業用IoTモニタリング'}
          </div>
        </div>
        
        <div className="header-right">
          <button className="lang-toggle" onClick={toggleLanguage}>
            <Globe size={16} />
            {language.toUpperCase()}
          </button>
          
          {!subscriptionData.isPro && !subscriptionData.isEnterprise && (
            <div className="status-badge status-badge-free">
              <div className="status-dot"></div>
              {language === 'en' ? 'Free Tier' : '無料版'}
            </div>
          )}
          
          {subscriptionData.isPro && (
            <div className="status-badge status-badge-pro">
              <div className="status-dot status-dot-pro"></div>
              {language === 'en' ? 'Professional' : 'プロフェッショナル'}
            </div>
          )}
          
          {subscriptionData.isEnterprise && (
            <div className="status-badge status-badge-enterprise">
              <div className="status-dot status-dot-enterprise"></div>
              {language === 'en' ? 'Enterprise' : 'エンタープライズ'}
            </div>
          )}
        </div>
      </header>

      {/* Main content */}
      <main className="app-main">
        <Dashboard subscriptionData={subscriptionData} language={language} />
      </main>

      {/* Error reporter */}
      {error && (
        <div className="error-reporter">
          <div className="error-content">
            <span>{error}</span>
            <button onClick={reportError} className="error-close">
              <X size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Feedback widget */}
      <div className="feedback-widget">
        {!showFeedback ? (
          <button
            className="feedback-trigger"
            onClick={() => setShowFeedback(true)}
          >
            <MessageCircle size={20} />
          </button>
        ) : (
          <div className="feedback-panel">
            <div className="feedback-header">
              <span className="feedback-title">
                {language === 'en' ? 'Share Feedback' : 'フィードバック'}
              </span>
              <button
                className="feedback-close"
                onClick={() => setShowFeedback(false)}
              >
                <X size={16} />
              </button>
            </div>
            <textarea
              className="feedback-input"
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder={language === 'en' ? 'Tell us what you think...' : 'ご意見をお聞かせください...'}
              rows={3}
            />
            <button
              className="feedback-submit"
              onClick={handleFeedbackSubmit}
              disabled={!feedback.trim()}
            >
              <Send size={16} />
              {language === 'en' ? 'Send' : '送信'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;