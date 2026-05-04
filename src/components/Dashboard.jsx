import React, { useState, useEffect } from 'react';
import { Monitor, Zap, AlertTriangle, Activity, Cpu, Thermometer } from 'lucide-react';
import { checkEntitlements } from '../lib/revenuecat';
import { subscribeToDevices, subscribeToAlerts, auth } from '../lib/firebase';
import DeviceGrid from './DeviceGrid';
import AlertPanel from './AlertPanel';
import MetricsChart from './MetricsChart';
import FirmwareManager from './FirmwareManager';

const Dashboard = () => {
  const [devices, setDevices] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [subscription, setSubscription] = useState({ isPro: false, isEnterprise: false, deviceLimit: 5 });
  const [loading, setLoading] = useState(true);
  const [selectedView, setSelectedView] = useState('overview');
  const [language, setLanguage] = useState('en');

  useEffect(() => {
    const loadSubscription = async () => {
      const entitlements = await checkEntitlements();
      setSubscription(entitlements);
    };

    const unsubscribeDevices = subscribeToDevices((deviceData) => {
      setDevices(deviceData);
      setLoading(false);
    });

    const unsubscribeAlerts = subscribeToAlerts(auth.currentUser?.uid, (alertData) => {
      setAlerts(alertData.slice(0, 5)); // Show latest 5 alerts
    });

    loadSubscription();

    return () => {
      unsubscribeDevices();
      unsubscribeAlerts();
    };
  }, []);

  const getHealthyDeviceCount = () => devices.filter(d => d.status === 'healthy').length;
  const getCriticalAlertCount = () => alerts.filter(a => a.severity === 'critical').length;
  const getAverageTemperature = () => {
    if (devices.length === 0) return 0;
    const temps = devices.map(d => d.temperature || 0);
    return (temps.reduce((a, b) => a + b, 0) / temps.length).toFixed(1);
  };

  const isFeatureLocked = (feature) => {
    if (feature === 'advanced_analytics' && !subscription.isPro) return true;
    if (feature === 'api_access' && !subscription.isEnterprise) return true;
    if (devices.length >= subscription.deviceLimit && feature === 'device_limit') return true;
    return false;
  };

  const text = {
    en: {
      title: 'Industrial IoT Fleet',
      subtitle: '産業システム監視 — リアルタイム制御',
      overview: 'Overview',
      devices: 'Devices',
      firmware: 'Firmware',
      alerts: 'Alerts',
      analytics: 'Analytics',
      healthyDevices: 'Healthy Devices',
      criticalAlerts: 'Critical Alerts',
      avgTemperature: 'Avg Temperature',
      totalDevices: 'Total Devices',
      upgradePrompt: 'Upgrade to Professional for advanced monitoring',
      deviceLimitReached: `Device limit reached (${subscription.deviceLimit})`,
      premiumFeature: 'Premium Feature'
    },
    ja: {
      title: '産業IoTフリート',
      subtitle: 'Industrial System Monitoring — Real-time Control',
      overview: '概要',
      devices: 'デバイス',
      firmware: 'ファームウェア',
      alerts: 'アラート',
      analytics: '分析',
      healthyDevices: '正常デバイス',
      criticalAlerts: '重要アラート',
      avgTemperature: '平均温度',
      totalDevices: '総デバイス数',
      upgradePrompt: '高度な監視にはプロフェッショナルプランにアップグレード',
      deviceLimitReached: `デバイス制限に達しました（${subscription.deviceLimit}）`,
      premiumFeature: 'プレミアム機能'
    }
  };

  const t = text[language];

  if (loading) {
    return (
      <div className="min-h-screen bg-kira-bg flex items-center justify-center">
        <div className="flex items-center gap-3 text-kira-text-secondary">
          <Activity className="w-5 h-5 animate-pulse" />
          <span className="font-space-mono text-xs uppercase tracking-wider">Loading Fleet Data...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-kira-bg relative">
      {/* Background Glow */}
      <div className="absolute top-[-120px] left-1/2 transform -translate-x-1/2 w-[600px] h-[600px] bg-gradient-radial from-kira-cyan/8 to-transparent pointer-events-none" />
      
      {/* Header */}
      <div className="max-w-6xl mx-auto px-6 pt-12 pb-8 animate-fade-in">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-kira-surface border border-kira-border rounded-lg">
              <Monitor className="w-6 h-6 text-kira-cyan" />
            </div>
            <div>
              <h1 className="font-cormorant text-3xl text-kira-text-primary font-light">
                {t.title}
              </h1>
              <p className="font-space-mono text-xs text-kira-cyan/60 uppercase tracking-wider mt-1">
                {t.subtitle}
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <button
              onClick={() => setLanguage(language === 'en' ? 'ja' : 'en')}
              className="px-4 py-2 bg-kira-surface border border-kira-border rounded-full font-space-mono text-xs text-kira-text-secondary uppercase tracking-wider hover:border-kira-border-focus transition-all duration-200"
            >
              {language.toUpperCase()}
            </button>
          </div>
        </div>
        
        {/* Subscription Status */}
        {!subscription.isPro && (
          <div className="mt-4 p-4 bg-gradient-to-r from-kira-cyan/5 to-kira-blue/5 border border-kira-cyan/20 rounded-lg animate-fade-in-delay">
            <div className="flex items-center gap-3">
              <Zap className="w-4 h-4 text-kira-cyan" />
              <span className="text-sm text-kira-text-secondary">{t.upgradePrompt}</span>
            </div>
          </div>
        )}
      </div>

      {/* Stats Overview */}
      <div className="max-w-6xl mx-auto px-6 mb-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 animate-fade-in-delay">
          <div className="bg-kira-surface/50 border border-kira-border rounded-lg p-4 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-kira-cyan to-kira-blue opacity-40" />
            <div className="flex items-center gap-3 mb-2">
              <Activity className="w-4 h-4 text-kira-cyan" />
              <span className="font-space-mono text-xs text-kira-text-hint uppercase tracking-wider">
                {t.healthyDevices}
              </span>
            </div>
            <div className="text-2xl font-cormorant text-kira-text-primary font-light">
              {getHealthyDeviceCount()}/{devices.length}
            </div>
          </div>
          
          <div className="bg-kira-surface/50 border border-kira-border rounded-lg p-4 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-kira-cyan to-kira-blue opacity-40" />
            <div className="flex items-center gap-3 mb-2">
              <AlertTriangle className="w-4 h-4 text-kira-cyan" />
              <span className="font-space-mono text-xs text-kira-text-hint uppercase tracking-wider">
                {t.criticalAlerts}
              </span>
            </div>
            <div className="text-2xl font-cormorant text-kira-text-primary font-light">
              {getCriticalAlertCount()}
            </div>
          </div>
          
          <div className="bg-kira-surface/50 border border-kira-border rounded-lg p-4 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-kira-cyan to-kira-blue opacity-40" />
            <div className="flex items-center gap-3 mb-2">
              <Thermometer className="w-4 h-4 text-kira-cyan" />
              <span className="font-space-mono text-xs text-kira-text-hint uppercase tracking-wider">
                {t.avgTemperature}
              </span>
            </div>
            <div className="text-2xl font-cormorant text-kira-text-primary font-light">
              {getAverageTemperature()}°C
            </div>
          </div>
          
          <div className="bg-kira-surface/50 border border-kira-border rounded-lg p-4 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-kira-cyan to-kira-blue opacity-40" />
            <div className="flex items-center gap-3 mb-2">
              <Cpu className="w-4 h-4 text-kira-cyan" />
              <span className="font-space-mono text-xs text-kira-text-hint uppercase tracking-wider">
                {t.totalDevices}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <div className="text-2xl font-cormorant text-kira-text-primary font-light">
                {devices.length}
              </div>
              {isFeatureLocked('device_limit') && (
                <span className="px-2 py-1 bg-kira-cyan/10 border border-kira-cyan/20 rounded text-xs text-kira-cyan font-space-mono uppercase tracking-wider">
                  Limit
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <div className="max-w-6xl mx-auto px-6 mb-8">
        <div className="flex gap-2 animate-fade-in-delay-2">
          {[
            { key: 'overview', label: t.overview, icon: Activity },
            { key: 'devices', label: t.devices, icon: Monitor },
            { key: 'firmware', label: t.firmware, icon: Cpu, locked: !subscription.isPro },
            { key: 'alerts', label: t.alerts, icon: AlertTriangle },
            { key: 'analytics', label: t.analytics, icon: Zap, locked: !subscription.isPro }
          ].map(({ key, label, icon: Icon, locked }) => (
            <button
              key={key}
              onClick={() => !locked && setSelectedView(key)}
              disabled={locked}
              className={`
                flex items-center gap-2 px-6 py-3 rounded-full font-space-mono text-xs uppercase tracking-wider transition-all duration-200
                ${selectedView === key 
                  ? 'bg-kira-cyan/10 border border-kira-cyan/40 text-kira-cyan' 
                  : 'bg-kira-surface border border-kira-border text-kira-text-secondary hover:border-kira-border-focus'
                }
                ${locked ? 'opacity-50 cursor-not-allowed' : 'hover:transform hover:-translate-y-0.5'}
              `}
            >
              <Icon className="w-4 h-4" />
              {label}
              {locked && (
                <span className="px-1.5 py-0.5 bg-kira-cyan/20 border border-kira-cyan/30 rounded text-[9px]">
                  PRO
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-6 pb-12">
        {selectedView === 'overview' && (
          <div className="space-y-8 animate-fade-in">
            <DeviceGrid devices={devices} subscription={subscription} language={language} />
            <div className="grid lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <MetricsChart devices={devices} subscription={subscription} language={language} />
              </div>
              <div>
                <AlertPanel alerts={alerts} language={language} />
              </div>
            </div>
          </div>
        )}
        
        {selectedView === 'devices' && (
          <div className="animate-fade-in">
            <DeviceGrid devices={devices} subscription={subscription} language={language} detailed={true} />
          </div>
        )}
        
        {selectedView === 'firmware' && (
          <div className="animate-fade-in">
            <FirmwareManager devices={devices} subscription={subscription} language={language} />
          </div>
        )}
        
        {selectedView === 'alerts' && (
          <div className="animate-fade-in">
            <AlertPanel alerts={alerts} language={language} detailed={true} />
          </div>
        )}
        
        {selectedView === 'analytics' && (
          <div className="animate-fade-in">
            <MetricsChart devices={devices} subscription={subscription} language={language} advanced={true} />
          </div>
        )}
      </div>
      
      {/* Divider */}
      <div className="flex justify-center mb-8">
        <div className="w-px h-8 bg-gradient-to-b from-transparent via-kira-cyan/25 to-transparent" />
      </div>
    </div>
  );
};

export default Dashboard;