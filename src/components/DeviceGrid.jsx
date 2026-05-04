import React, { useState, useEffect } from 'react';
import { Search, Filter, Grid, List, Plus, Wifi, WifiOff } from 'lucide-react';
import { onValue, ref } from 'firebase/database';
import { realtimeDb } from '../lib/firebase';
import DeviceCard from './DeviceCard';
import { checkEntitlements } from '../lib/revenuecat';

const DeviceGrid = ({ user }) => {
  const [devices, setDevices] = useState([]);
  const [filteredDevices, setFilteredDevices] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState('grid');
  const [filterStatus, setFilterStatus] = useState('all');
  const [loading, setLoading] = useState(true);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isPro, setIsPro] = useState(false);
  const [language, setLanguage] = useState('en');

  useEffect(() => {
    checkEntitlements().then(setIsPro);
  }, []);

  useEffect(() => {
    if (!user) return;

    const devicesRef = ref(realtimeDb, `users/${user.uid}/devices`);
    const unsubscribe = onValue(devicesRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const deviceArray = Object.entries(data).map(([id, device]) => ({
          id,
          ...device,
          lastSeen: new Date(device.lastSeen || Date.now())
        }));
        setDevices(deviceArray);
        setFilteredDevices(deviceArray);
      } else {
        setDevices([]);
        setFilteredDevices([]);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    let filtered = devices;

    if (searchTerm) {
      filtered = filtered.filter(device => 
        device.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        device.model?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        device.location?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (filterStatus !== 'all') {
      filtered = filtered.filter(device => device.status === filterStatus);
    }

    setFilteredDevices(filtered);
  }, [devices, searchTerm, filterStatus]);

  const statusCounts = {
    online: devices.filter(d => d.status === 'online').length,
    offline: devices.filter(d => d.status === 'offline').length,
    warning: devices.filter(d => d.status === 'warning').length,
    error: devices.filter(d => d.status === 'error').length
  };

  const translations = {
    en: {
      title: 'Device Fleet',
      subtitle: 'Real-time monitoring for industrial systems',
      search: 'Search devices...',
      all: 'All',
      online: 'Online',
      offline: 'Offline',
      warning: 'Warning',
      error: 'Error',
      addDevice: 'Add Device',
      noDevices: 'No devices found',
      noDevicesDesc: 'Connect your first device to start monitoring',
      deviceLimit: 'Device limit reached',
      upgradePrompt: 'Upgrade to Pro for unlimited devices'
    },
    ja: {
      title: 'デバイス管理',
      subtitle: '産業システムのリアルタイム監視',
      search: 'デバイスを検索...',
      all: 'すべて',
      online: 'オンライン',
      offline: 'オフライン',
      warning: '警告',
      error: 'エラー',
      addDevice: 'デバイス追加',
      noDevices: 'デバイスが見つかりません',
      noDevicesDesc: '最初のデバイスを接続して監視を開始',
      deviceLimit: 'デバイス上限に達しました',
      upgradePrompt: 'Proにアップグレードして無制限デバイス'
    }
  };

  const t = translations[language];
  const maxDevices = isPro ? Infinity : 5;
  const canAddDevice = devices.length < maxDevices;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-pulse">
          <div className="w-8 h-8 bg-cyan-500/20 rounded-full animate-ping"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Background Glow */}
      <div className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-32 w-[600px] h-[600px] bg-gradient-radial from-cyan-500/8 to-transparent pointer-events-none"></div>
      
      {/* Header */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-light text-primary font-serif">{t.title}</h1>
            <p className="text-secondary mt-1">{t.subtitle}</p>
          </div>
          <div className="flex items-center gap-3">
            {/* Language Toggle */}
            <button
              onClick={() => setLanguage(language === 'en' ? 'ja' : 'en')}
              className="px-3 py-1.5 bg-surface border border-cyan-500/20 rounded-full text-xs font-mono uppercase tracking-wider text-cyan-400 hover:bg-cyan-500/10 transition-all"
            >
              {language === 'en' ? 'JA' : 'EN'}
            </button>
            
            {/* Connection Status */}
            <div className="flex items-center gap-2 px-3 py-1.5 bg-surface border border-cyan-500/20 rounded-full">
              {isOnline ? (
                <>
                  <Wifi className="w-3 h-3 text-cyan-400" />
                  <span className="text-xs font-mono text-cyan-400">ONLINE</span>
                </>
              ) : (
                <>
                  <WifiOff className="w-3 h-3 text-red-400" />
                  <span className="text-xs font-mono text-red-400">OFFLINE</span>
                </>
              )}
            </div>
          </div>
        </div>
        
        {/* Status Overview */}
        <div className="flex gap-4">
          {Object.entries(statusCounts).map(([status, count]) => (
            <div key={status} className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${
                status === 'online' ? 'bg-green-400' :
                status === 'warning' ? 'bg-yellow-400' :
                status === 'error' ? 'bg-red-400' : 'bg-gray-400'
              }`}></div>
              <span className="text-xs font-mono uppercase tracking-wider text-secondary">
                {t[status]}: {count}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row gap-4">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-secondary" />
          <input
            type="text"
            placeholder={t.search}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-surface border border-cyan-500/20 rounded-lg text-primary placeholder:text-hint focus:border-cyan-500/50 focus:bg-cyan-500/5 transition-all outline-none"
          />
        </div>
        
        {/* Filter */}
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-secondary" />
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-4 py-3 bg-surface border border-cyan-500/20 rounded-lg text-primary focus:border-cyan-500/50 focus:bg-cyan-500/5 transition-all outline-none"
          >
            <option value="all">{t.all}</option>
            <option value="online">{t.online}</option>
            <option value="offline">{t.offline}</option>
            <option value="warning">{t.warning}</option>
            <option value="error">{t.error}</option>
          </select>
        </div>
        
        {/* View Mode */}
        <div className="flex bg-surface border border-cyan-500/20 rounded-lg overflow-hidden">
          <button
            onClick={() => setViewMode('grid')}
            className={`p-3 ${viewMode === 'grid' ? 'bg-cyan-500/20 text-cyan-400' : 'text-secondary hover:text-primary'} transition-all`}
          >
            <Grid className="w-4 h-4" />
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`p-3 ${viewMode === 'list' ? 'bg-cyan-500/20 text-cyan-400' : 'text-secondary hover:text-primary'} transition-all`}
          >
            <List className="w-4 h-4" />
          </button>
        </div>
        
        {/* Add Device */}
        {canAddDevice ? (
          <button className="flex items-center gap-2 px-6 py-3 bg-cyan-500/10 border border-cyan-500/30 rounded-full text-cyan-400 hover:bg-cyan-500/20 hover:border-cyan-500/50 transition-all">
            <Plus className="w-4 h-4" />
            <span className="font-mono text-xs uppercase tracking-wider">{t.addDevice}</span>
          </button>
        ) : (
          <div className="px-4 py-2 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
            <p className="text-xs text-yellow-400">{t.deviceLimit}</p>
            <p className="text-xs text-hint">{t.upgradePrompt}</p>
          </div>
        )}
      </div>

      {/* Device Grid */}
      {filteredDevices.length > 0 ? (
        <div className={`grid gap-6 ${
          viewMode === 'grid' 
            ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3' 
            : 'grid-cols-1'
        }`}>
          {filteredDevices.map((device, index) => (
            <div
              key={device.id}
              className="animate-fadeInUp"
              style={{ animationDelay: `${index * 0.1}s`, animationFillMode: 'both' }}
            >
              <DeviceCard 
                device={device} 
                viewMode={viewMode}
                language={language}
                isPro={isPro}
              />
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12">
          <div className="w-16 h-16 mx-auto mb-4 bg-cyan-500/10 rounded-full flex items-center justify-center">
            <Grid className="w-8 h-8 text-cyan-400/50" />
          </div>
          <h3 className="text-lg font-light text-primary mb-2">{t.noDevices}</h3>
          <p className="text-secondary">{t.noDevicesDesc}</p>
        </div>
      )}

      <style jsx>{`
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(12px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-fadeInUp {
          animation: fadeInUp 0.6s ease both;
        }
      `}</style>
    </div>
  );
};

export default DeviceGrid;