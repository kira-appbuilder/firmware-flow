import React, { useState, useEffect } from 'react';
import { AlertTriangle, Bell, BellOff, Mail, MessageSquare, X, Settings } from 'lucide-react';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth, db } from '../lib/firebase';
import { collection, query, where, orderBy, onSnapshot, updateDoc, doc } from 'firebase/firestore';
import { checkEntitlements } from '../lib/revenuecat';

const AlertPanel = ({ language }) => {
  const [user] = useAuthState(auth);
  const [alerts, setAlerts] = useState([]);
  const [isProUser, setIsProUser] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkEntitlements().then(setIsProUser);
  }, []);

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'alerts'),
      where('userId', '==', user.uid),
      orderBy('timestamp', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const alertsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        timestamp: doc.data().timestamp?.toDate()
      }));
      setAlerts(alertsData);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const markAsRead = async (alertId) => {
    if (!user) return;
    await updateDoc(doc(db, 'alerts', alertId), {
      read: true
    });
  };

  const dismissAlert = async (alertId) => {
    if (!user) return;
    await updateDoc(doc(db, 'alerts', alertId), {
      dismissed: true
    });
  };

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'critical': return '#f07a6a';
      case 'warning': return '#f5c87a';
      case 'info': return '#7de8e8';
      default: return '#6ab0f5';
    }
  };

  const getSeverityText = (severity) => {
    if (language === 'ja') {
      switch (severity) {
        case 'critical': return '緊急';
        case 'warning': return '警告';
        case 'info': return '情報';
        default: return '通知';
      }
    }
    return severity?.toUpperCase() || 'ALERT';
  };

  const unreadCount = alerts.filter(alert => !alert.read && !alert.dismissed).length;

  return (
    <div className="alert-panel">
      {/* Background glow */}
      <div className="alert-glow"></div>
      
      <div className="alert-header">
        <div className="alert-title-section">
          <h2 className="alert-title">
            {language === 'ja' ? 'システム通知' : 'System Alerts'}
          </h2>
          <p className="alert-subtitle">
            {language === 'ja' 
              ? '重要な状況を即座に把握。' 
              : 'Critical insights at a glance'}
          </p>
        </div>
        
        <div className="alert-controls">
          {unreadCount > 0 && (
            <div className="unread-badge">
              <Bell size={12} />
              {unreadCount}
            </div>
          )}
          
          <button 
            className="notification-toggle"
            onClick={() => setNotificationsEnabled(!notificationsEnabled)}
          >
            {notificationsEnabled ? <Bell size={16} /> : <BellOff size={16} />}
          </button>
        </div>
      </div>

      <div className="alerts-list">
        {loading ? (
          <div className="loading-state">
            <div className="pulse-dot"></div>
            {language === 'ja' ? '読み込み中...' : 'Loading alerts...'}
          </div>
        ) : alerts.length === 0 ? (
          <div className="empty-state">
            <Bell size={24} style={{ opacity: 0.3 }} />
            <p>
              {language === 'ja' 
                ? 'アラートはありません' 
                : 'No alerts at this time'}
            </p>
          </div>
        ) : (
          alerts
            .filter(alert => !alert.dismissed)
            .slice(0, isProUser ? alerts.length : 3)
            .map((alert, index) => (
              <div 
                key={alert.id}
                className={`alert-item ${!alert.read ? 'unread' : ''}`}
                style={{ 
                  '--accent-color': getSeverityColor(alert.severity),
                  animationDelay: `${index * 0.1}s`
                }}
                onClick={() => !alert.read && markAsRead(alert.id)}
              >
                <div className="alert-content">
                  <div className="alert-meta">
                    <span className="severity-badge">
                      <AlertTriangle size={10} />
                      {getSeverityText(alert.severity)}
                    </span>
                    <span className="device-badge">
                      {alert.deviceName}
                    </span>
                    <span className="timestamp">
                      {alert.timestamp?.toLocaleTimeString([], { 
                        hour: '2-digit', 
                        minute: '2-digit' 
                      })}
                    </span>
                  </div>
                  
                  <h3 className="alert-message">
                    {alert.message}
                  </h3>
                  
                  {alert.details && (
                    <p className="alert-details">
                      {alert.details}
                    </p>
                  )}
                  
                  {isProUser && alert.notificationMethods && (
                    <div className="notification-methods">
                      {alert.notificationMethods.email && <Mail size={12} />}
                      {alert.notificationMethods.sms && <MessageSquare size={12} />}
                    </div>
                  )}
                </div>
                
                <button 
                  className="dismiss-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    dismissAlert(alert.id);
                  }}
                >
                  <X size={14} />
                </button>
              </div>
            ))
        )}
        
        {!isProUser && alerts.length > 3 && (
          <div className="upgrade-prompt">
            <Settings size={16} />
            <span>
              {language === 'ja' 
                ? 'プロプランですべてのアラートを表示' 
                : 'Upgrade to Pro for unlimited alerts'}
            </span>
          </div>
        )}
      </div>

      <style jsx>{`
        .alert-panel {
          position: relative;
          background: rgba(125, 232, 232, 0.04);
          border: 0.5px solid rgba(125, 232, 232, 0.18);
          border-radius: 16px;
          padding: 24px;
          margin-bottom: 24px;
          transition: border-color 0.3s;
        }

        .alert-glow {
          position: absolute;
          top: -120px;
          left: 50%;
          transform: translateX(-50%);
          width: 400px;
          height: 400px;
          background: radial-gradient(ellipse, rgba(125, 232, 232, 0.08) 0%, transparent 70%);
          pointer-events: none;
          z-index: -1;
        }

        .alert-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 24px;
        }

        .alert-title {
          font-family: 'Cormorant Garamond', serif;
          font-size: 24px;
          font-weight: 300;
          color: rgba(245, 240, 250, 0.92);
          margin: 0 0 4px 0;
        }

        .alert-subtitle {
          font-family: 'Zen Kaku Gothic New', sans-serif;
          font-size: 14px;
          color: rgba(245, 240, 250, 0.45);
          margin: 0;
        }

        .alert-controls {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .unread-badge {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 6px 14px;
          background: rgba(240, 122, 106, 0.1);
          border: 0.5px solid rgba(240, 122, 106, 0.3);
          border-radius: 40px;
          font-family: 'Space Mono', monospace;
          font-size: 11px;
          color: #f07a6a;
          letter-spacing: 0.1em;
        }

        .notification-toggle {
          background: rgba(125, 232, 232, 0.1);
          border: 0.5px solid rgba(125, 232, 232, 0.35);
          border-radius: 40px;
          padding: 10px;
          color: #7de8e8;
          cursor: pointer;
          transition: all 0.2s;
        }

        .notification-toggle:hover {
          background: rgba(125, 232, 232, 0.18);
          border-color: rgba(125, 232, 232, 0.6);
          transform: translateY(-1px);
        }

        .alerts-list {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .alert-item {
          position: relative;
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          padding: 16px;
          background: rgba(245, 240, 250, 0.02);
          border: 0.5px solid rgba(245, 240, 250, 0.08);
          border-radius: 12px;
          cursor: pointer;
          transition: all 0.3s;
          animation: fadeInUp 0.6s ease both;
          overflow: hidden;
        }

        .alert-item.unread {
          border-left: 2px solid var(--accent-color);
        }

        .alert-item:hover {
          background: rgba(245, 240, 250, 0.04);
          border-color: rgba(245, 240, 250, 0.15);
          transform: translateY(-1px);
        }

        .alert-content {
          flex: 1;
        }

        .alert-meta {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 8px;
        }

        .severity-badge {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 4px 10px;
          background: rgba(var(--accent-color-rgb, 125, 232, 232), 0.1);
          border: 0.5px solid rgba(var(--accent-color-rgb, 125, 232, 232), 0.3);
          border-radius: 40px;
          font-family: 'Space Mono', monospace;
          font-size: 9px;
          color: var(--accent-color);
          letter-spacing: 0.1em;
          text-transform: uppercase;
        }

        .device-badge {
          font-family: 'Space Mono', monospace;
          font-size: 10px;
          color: rgba(245, 240, 250, 0.45);
          letter-spacing: 0.1em;
        }

        .timestamp {
          font-family: 'Space Mono', monospace;
          font-size: 10px;
          color: rgba(245, 240, 250, 0.3);
          letter-spacing: 0.1em;
          margin-left: auto;
        }

        .alert-message {
          font-size: 15px;
          font-weight: 400;
          color: rgba(245, 240, 250, 0.92);
          margin: 0 0 4px 0;
          line-height: 1.4;
        }

        .alert-details {
          font-size: 13px;
          color: rgba(245, 240, 250, 0.6);
          margin: 0 0 8px 0;
          line-height: 1.5;
        }

        .notification-methods {
          display: flex;
          gap: 8px;
          color: rgba(125, 232, 232, 0.6);
        }

        .dismiss-btn {
          background: none;
          border: none;
          color: rgba(245, 240, 250, 0.3);
          cursor: pointer;
          padding: 4px;
          border-radius: 4px;
          transition: all 0.2s;
        }

        .dismiss-btn:hover {
          color: rgba(245, 240, 250, 0.6);
          background: rgba(245, 240, 250, 0.05);
        }

        .loading-state {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 24px;
          color: rgba(245, 240, 250, 0.45);
          justify-content: center;
        }

        .pulse-dot {
          width: 8px;
          height: 8px;
          background: #7de8e8;
          border-radius: 50%;
          animation: pulse 2s infinite;
        }

        .empty-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
          padding: 32px 24px;
          color: rgba(245, 240, 250, 0.45);
          text-align: center;
        }

        .upgrade-prompt {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 16px;
          background: rgba(106, 176, 245, 0.06);
          border: 0.5px solid rgba(106, 176, 245, 0.2);
          border-radius: 12px;
          color: rgba(106, 176, 245, 0.8);
          font-size: 14px;
          cursor: pointer;
          transition: all 0.2s;
        }

        .upgrade-prompt:hover {
          background: rgba(106, 176, 245, 0.1);
          border-color: rgba(106, 176, 245, 0.4);
        }

        @keyframes fadeInUp {
          from { 
            opacity: 0; 
            transform: translateY(12px); 
          }
          to   { 
            opacity: 1; 
            transform: translateY(0); 
          }
        }

        @keyframes pulse {
          0%, 100% { opacity: 0.3; }
          50%      { opacity: 0.8; }
        }
      `}</style>
    </div>
  );
};

export default AlertPanel;