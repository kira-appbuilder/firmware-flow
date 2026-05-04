import React, { useState } from 'react';
import { 
  Cpu, 
  MemoryStick, 
  Thermometer, 
  Wifi, 
  Battery, 
  Activity,
  MapPin,
  Settings,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Clock,
  Zap
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ja, enUS } from 'date-fns/locale';

const DeviceCard = ({ device, viewMode = 'grid', language = 'en', isPro = false }) => {
  const [showDetails, setShowDetails] = useState(false);
  
  const {
    name,
    model,
    status,
    location,
    firmwareVersion,
    lastSeen,
    metrics = {},
    connectivity = {},
    battery = null
  } = device;

  const {
    cpu = 0,
    memory = 0,
    temperature = 0,
    uptime = 0
  } = metrics;

  const {
    signal = 0,
    protocol = 'WiFi'
  } = connectivity;

  const translations = {
    en: {
      lastSeen: 'Last seen',
      firmware: 'Firmware',
      uptime: 'Uptime',
      signal: 'Signal',
      battery: 'Battery',
      configure: 'Configure',
      details: 'Details',
      location: 'Location',
      model: 'Model',
      temperature: 'Temperature',
      cpuUsage: 'CPU Usage',
      memoryUsage: 'Memory Usage',
      online: 'Online',
      offline: 'Offline',
      warning: 'Warning',
      error: 'Error',
      unknown: 'Unknown',
      proFeature: 'Pro Feature'
    },
    ja: {
      lastSeen: '最終確認',
      firmware: 'ファームウェア',
      uptime: '稼働時間',
      signal: '信号強度',
      battery: 'バッテリー',
      configure: '設定',
      details: '詳細',
      location: '場所',
      model: 'モデル',
      temperature: '温度',
      cpuUsage: 'CPU使用率',
      memoryUsage: 'メモリ使用率',
      online: 'オンライン',
      offline: 'オフライン',
      warning: '警告',
      error: 'エラー',
      unknown: '不明',
      proFeature: 'Pro機能'
    }
  };

  const t = translations[language];
  const locale = language === 'ja' ? ja : enUS;

  const getStatusIcon = () => {
    switch (status) {
      case 'online':
        return <CheckCircle className="w-4 h-4 text-green-400" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-yellow-400" />;
      case 'error':
        return <XCircle className="w-4 h-4 text-red-400" />;
      default:
        return <XCircle className="w-4 h-4 text-gray-400" />;
    }
  };

  const getStatusColor = () => {
    switch (status) {
      case 'online': return 'green';
      case 'warning': return 'yellow';
      case 'error': return 'red';
      default: return 'gray';
    }
  };

  const formatUptime = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  };

  const getMetricColor = (value, type) => {
    if (type === 'temperature') {
      if (value > 70) return 'text-red-400';
      if (value > 50) return 'text-yellow-400';
      return 'text-green-400';
    }
    
    if (value > 80) return 'text-red-400';
    if (value > 60) return 'text-yellow-400';
    return 'text-green-400';
  };

  if (viewMode === 'list') {
    return (
      <div className="relative overflow-hidden bg-surface/50 border border-cyan-500/20 rounded-lg p-4 hover:border-cyan-500/40 hover:bg-cyan-500/5 transition-all group">
        {/* Left Border Accent */}
        <div className="absolute top-0 left-0 w-0.5 h-full bg-gradient-to-b from-cyan-400 to-blue-400 opacity-40"></div>
        
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3">
              {getStatusIcon()}
              <div>
                <h3 className="font-medium text-primary">{name}</h3>
                <p className="text-xs text-secondary">{model}</p>
              </div>
            </div>
            
            {location && (
              <div className="flex items-center gap-1 text-xs text-hint">
                <MapPin className="w-3 h-3" />
                <span>{location}</span>
              </div>
            )}
          </div>
          
          <div className="flex items-center gap-6">
            {/* Quick Metrics */}
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1">
                <Cpu className="w-3 h-3 text-secondary" />
                <span className={`text-xs font-mono ${getMetricColor(cpu, 'cpu')}`}>
                  {cpu.toFixed(0)}%
                </span>
              </div>
              
              <div className="flex items-center gap-1">
                <Thermometer className="w-3 h-3 text-secondary" />
                <span className={`text-xs font-mono ${getMetricColor(temperature, 'temperature')}`}>
                  {temperature.toFixed(0)}°C
                </span>
              </div>
              
              <div className="flex items-center gap-1">
                <Clock className="w-3 h-3 text-secondary" />
                <span className="text-xs font-mono text-hint">
                  {formatDistanceToNow(lastSeen, { addSuffix: true, locale })}
                </span>
              </div>
            </div>
            
            <button className="p-2 hover:bg-cyan-500/10 rounded-lg transition-all">
              <Settings className="w-4 h-4 text-secondary" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden bg-surface/50 border border-cyan-500/20 rounded-xl p-6 hover:border-cyan-500/40 hover:bg-cyan-500/5 transition-all group hover:-translate-y-0.5">
      {/* Left Border Accent */}
      <div className="absolute top-0 left-0 w-0.5 h-full bg-gradient-to-b from-cyan-400 to-blue-400 opacity-40"></div>
      
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          {getStatusIcon()}
          <div>
            <h3 className="font-medium text-primary">{name}</h3>
            <div className="flex items-center gap-2 mt-1">
              <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-mono uppercase tracking-wider bg-${getStatusColor()}-500/10 text-${getStatusColor()}-400 border border-${getStatusColor()}-500/20`}>
                {t[status] || t.unknown}
              </span>
              {!isPro && (
                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-mono uppercase tracking-wider bg-amber-500/10 text-amber-400 border border-amber-500/20">
                  {t.proFeature}
                </span>
              )}
            </div>
          </div>
        </div>
        
        <button 
          onClick={() => setShowDetails(!showDetails)}
          className="p-2 hover:bg-cyan-500/10 rounded-lg transition-all"
        >
          <Settings className="w-4 h-4 text-secondary" />
        </button>
      </div>
      
      {/* Device Info */}
      <div className="space-y-3 mb-4">
        <div className="flex items-center gap-2 text-xs text-secondary">
          <span className="font-mono uppercase tracking-wider">{t.model}:</span>
          <span>{model}</span>
        </div>
        
        {location && (
          <div className="flex items-center gap-2 text-xs text-secondary">
            <MapPin className="w-3 h-3" />
            <span>{location}</span>
          </div>
        )}
        
        <div className="flex items-center gap-2 text-xs text-hint">
          <Clock className="w-3 h-3" />
          <span>{t.lastSeen}: {formatDistanceToNow(lastSeen, { addSuffix: true, locale })}</span>
        </div>
      </div>
      
      {/* Metrics Grid */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="p-3 bg-cyan-500/5 border border-cyan-500/10 rounded-lg">
          <div className="flex items-center gap-2 mb-2">
            <Cpu className="w-4 h-4 text-cyan-400" />
            <span className="text-xs font-mono uppercase tracking-wider text-cyan-400">CPU</span>
          </div>
          <div className={`text-lg font-mono ${getMetricColor(cpu, 'cpu')}`}>
            {cpu.toFixed(0)}%
          </div>
        </div>
        
        <div className="p-3 bg-cyan-500/5 border border-cyan-500/10 rounded-lg">
          <div className="flex items-center gap-2 mb-2">
            <MemoryStick className="w-4 h-4 text-cyan-400" />
            <span className="text-xs font-mono uppercase tracking-wider text-cyan-400">RAM</span>
          </div>
          <div className={`text-lg font-mono ${getMetricColor(memory, 'memory')}`}>
            {memory.toFixed(0)}%
          </div>
        </div>
        
        <div className="p-3 bg-cyan-500/5 border border-cyan-500/10 rounded-lg">
          <div className="flex items-center gap-2 mb-2">
            <Thermometer className="w-4 h-4 text-cyan-400" />
            <span className="text-xs font-mono uppercase tracking-wider text-cyan-400">TEMP</span>
          </div>
          <div className={`text-lg font-mono ${getMetricColor(temperature, 'temperature')}`}>
            {temperature.toFixed(0)}°C
          </div>
        </div>
        
        <div className="p-3 bg-cyan-500/5 border border-cyan-500/10 rounded-lg">
          <div className="flex items-center gap-2 mb-2">
            <Wifi className="w-4 h-4 text-cyan-400" />
            <span className="text-xs font-mono uppercase tracking-wider text-cyan-400">SIGNAL</span>
          </div>
          <div className={`text-lg font-mono ${getMetricColor(signal, 'signal')}`}>
            {signal.toFixed(0)}%
          </div>
        </div>
      </div>
      
      {/* Footer */}
      <div className="flex items-center justify-between pt-3 border-t border-cyan-500/10">
        <div className="flex items-center gap-4">
          <div className="text-xs">
            <span className="text-hint">{t.firmware}: </span>
            <span className="font-mono text-secondary">{firmwareVersion}</span>
          </div>
          
          {battery !== null && (
            <div className="flex items-center gap-1">
              <Battery className="w-3 h-3 text-secondary" />
              <span className="text-xs font-mono text-secondary">{battery}%</span>
            </div>
          )}
        </div>
        
        <div className="flex items-center gap-2">
          <Activity className={`w-3 h-3 animate-pulse ${
            status === 'online' ? 'text-green-400' :
            status === 'warning' ? 'text-yellow-400' :
            status === 'error' ? 'text-red-400' : 'text-gray-400'
          }`} />
          <span className="text-xs font-mono text-hint">
            {formatUptime(uptime)}
          </span>
        </div>
      </div>
      
      {/* Pro Badge */}
      {isPro && (
        <div className="absolute top-4 right-4">
          <div className="flex items-center gap-1 px-2 py-1 bg-amber-500/10 border border-amber-500/20 rounded-full">
            <Zap className="w-3 h-3 text-amber-400" />
            <span className="text-xs font-mono text-amber-400">PRO</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default DeviceCard;