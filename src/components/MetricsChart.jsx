import React, { useState, useEffect } from 'react';
import { LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { Activity, Cpu, HardDrive, Thermometer, Wifi, TrendingUp, Settings, Eye, EyeOff } from 'lucide-react';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth, database } from '../lib/firebase';
import { ref, onValue } from 'firebase/database';
import { checkEntitlements } from '../lib/revenuecat';

const MetricsChart = ({ selectedDevice, language }) => {
  const [user] = useAuthState(auth);
  const [isProUser, setIsProUser] = useState(false);
  const [metricsData, setMetricsData] = useState([]);
  const [selectedMetric, setSelectedMetric] = useState('cpu');
  const [chartType, setChartType] = useState('line');
  const [timeRange, setTimeRange] = useState('1h');
  const [loading, setLoading] = useState(true);
  const [visibleMetrics, setVisibleMetrics] = useState({
    cpu: true,
    memory: true,
    temperature: false,
    network: false
  });

  useEffect(() => {
    checkEntitlements().then(setIsProUser);
  }, []);

  useEffect(() => {
    if (!user || !selectedDevice) return;

    const metricsRef = ref(database, `metrics/${selectedDevice}`);
    const unsubscribe = onValue(metricsRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        const processedData = Object.entries(data)
          .map(([timestamp, metrics]) => ({
            timestamp: parseInt(timestamp),
            time: new Date(parseInt(timestamp)).toLocaleTimeString([], { 
              hour: '2-digit', 
              minute: '2-digit' 
            }),
            ...metrics
          }))
          .sort((a, b) => a.timestamp - b.timestamp)
          .slice(-50); // Keep last 50 data points
        
        setMetricsData(processedData);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user, selectedDevice]);

  const getMetricConfig = (metric) => {
    const configs = {
      cpu: {
        label: language === 'ja' ? 'CPU使用率' : 'CPU Usage',
        unit: '%',
        color: '#7de8e8',
        icon: Cpu,
        max: 100
      },
      memory: {
        label: language === 'ja' ? 'メモリ使用率' : 'Memory Usage',
        unit: '%',
        color: '#6ab0f5',
        icon: HardDrive,
        max: 100
      },
      temperature: {
        label: language === 'ja' ? '温度' : 'Temperature',
        unit: '°C',
        color: '#f07a6a',
        icon: Thermometer,
        max: 85
      },
      network: {
        label: language === 'ja' ? 'ネットワーク' : 'Network',
        unit: 'Mbps',
        color: '#f5c87a',
        icon: Wifi,
        max: 1000
      }
    };
    return configs[metric] || configs.cpu;
  };

  const getCurrentValue = (metric) => {
    if (!metricsData.length) return 0;
    const latest = metricsData[metricsData.length - 1];
    return latest[metric] || 0;
  };

  const getStatus = (metric, value) => {
    const config = getMetricConfig(metric);
    const percentage = (value / config.max) * 100;
    
    if (percentage > 80) return { status: 'critical', color: '#f07a6a' };
    if (percentage > 60) return { status: 'warning', color: '#f5c87a' };
    return { status: 'normal', color: config.color };
  };

  const toggleMetricVisibility = (metric) => {
    if (!isProUser && Object.values(visibleMetrics).filter(Boolean).length >= 2 && !visibleMetrics[metric]) {
      return; // Free users can only see 2 metrics
    }
    
    setVisibleMetrics(prev => ({
      ...prev,
      [metric]: !prev[metric]
    }));
  };

  const customTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="chart-tooltip">
          <div className="tooltip-time">{label}</div>
          {payload.map((entry, index) => {
            const config = getMetricConfig(entry.dataKey);
            return (
              <div key={index} className="tooltip-entry">
                <span 
                  className="tooltip-dot" 
                  style={{ backgroundColor: entry.color }}
                ></span>
                <span className="tooltip-label">{config.label}:</span>
                <span className="tooltip-value">
                  {entry.value?.toFixed(1)}{config.unit}
                </span>
              </div>
            );
          })}
        </div>
      );
    }
    return null;
  };

  const renderChart = () => {
    const visibleData = metricsData.map(item => {
      const filtered = { time: item.time, timestamp: item.timestamp };
      Object.keys(visibleMetrics).forEach(metric => {
        if (visibleMetrics[metric]) {
          filtered[metric] = item[metric];
        }
      });
      return filtered;
    });

    switch (chartType) {
      case 'area':
        return (
          <AreaChart data={visibleData}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(245,240,250,0.1)" />
            <XAxis 
              dataKey="time" 
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 10, fill: 'rgba(245,240,250,0.45)' }}
            />
            <YAxis 
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 10, fill: 'rgba(245,240,250,0.45)' }}
            />
            <Tooltip content={customTooltip} />
            {Object.keys(visibleMetrics).map(metric => {
              if (!visibleMetrics[metric]) return null;
              const config = getMetricConfig(metric);
              return (
                <Area
                  key={metric}
                  type="monotone"
                  dataKey={metric}
                  stroke={config.color}
                  fill={config.color}
                  fillOpacity={0.1}
                  strokeWidth={2}
                />
              );
            })}
          </AreaChart>
        );
      
      case 'bar':
        return (
          <BarChart data={visibleData.slice(-10)}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(245,240,250,0.1)" />
            <XAxis 
              dataKey="time" 
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 10, fill: 'rgba(245,240,250,0.45)' }}
            />
            <YAxis 
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 10, fill: 'rgba(245,240,250,0.45)' }}
            />
            <Tooltip content={customTooltip} />
            {Object.keys(visibleMetrics).map(metric => {
              if (!visibleMetrics[metric]) return null;
              const config = getMetricConfig(metric);
              return (
                <Bar
                  key={metric}
                  dataKey={metric}
                  fill={config.color}
                  fillOpacity={0.8}
                  radius={[2, 2, 0, 0]}
                />
              );
            })}
          </BarChart>
        );
      
      default:
        return (
          <LineChart data={visibleData}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(245,240,250,0.1)" />
            <XAxis 
              dataKey="time" 
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 10, fill: 'rgba(245,240,250,0.45)' }}
            />
            <YAxis 
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 10, fill: 'rgba(245,240,250,0.45)' }}
            />
            <Tooltip content={customTooltip} />
            {Object.keys(visibleMetrics).map(metric => {
              if (!visibleMetrics[metric]) return null;
              const config = getMetricConfig(metric);
              return (
                <Line
                  key={metric}
                  type="monotone"
                  dataKey={metric}
                  stroke={config.color}
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4, fill: config.color }}
                />
              );
            })}
          </LineChart>
        );
    }
  };

  if (!selectedDevice) {
    return (
      <div className="metrics-empty">
        <Activity size={32} style={{ opacity: 0.3 }} />
        <p>
          {language === 'ja' 
            ? 'デバイスを選択してメトリクスを表示' 
            : 'Select a device to view metrics'}
        </p>
      </div>
    );
  }

  return (
    <div className="metrics-chart">
      {/* Background glow */}
      <div className="metrics-glow"></div>
      
      <div className="metrics-header">
        <div className="metrics-title-section">
          <h2 className="metrics-title">
            {language === 'ja' ? 'パフォーマンス分析' : 'Performance Analytics'}
          </h2>
          <p className="metrics-subtitle">
            {language === 'ja' 
              ? 'リアルタイムでシステムの鼓動を感じる。' 
              : 'Real-time system pulse monitoring'}
            </p>
        </div>
        
        <div className="chart-controls">
          <div className="chart-type-selector">
            <button 
              className={`control-btn ${chartType === 'line' ? 'active' : ''}`}
              onClick={() => setChartType('line')}
            >
              <TrendingUp size={14} />
            </button>
            <button 
              className={`control-btn ${chartType === 'area' ? 'active' : ''}`}
              onClick={() => setChartType('area')}
            >
              <Activity size={14} />
            </button>
            {isProUser && (
              <button 
                className={`control-btn ${chartType === 'bar' ? 'active' : ''}`}
                onClick={() => setChartType('bar')}
              >
                <Settings size={14} />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="metrics-overview">
        {Object.keys(visibleMetrics).map(metric => {
          const config = getMetricConfig(metric);
          const IconComponent = config.icon;
          const currentValue = getCurrentValue(metric);
          const status = getStatus(metric, currentValue);
          
          return (
            <div 
              key={metric}
              className={`metric-card ${visibleMetrics[metric] ? 'active' : ''}`}
              style={{ '--metric-color': config.color }}
              onClick={() => toggleMetricVisibility(metric)}
            >
              <div className="metric-header">
                <IconComponent size={16} />
                <span className="metric-name">{config.label}</span>
                <button className="visibility-toggle">
                  {visibleMetrics[metric] ? <Eye size={12} /> : <EyeOff size={12} />}
                </button>
              </div>
              
              <div className="metric-value">
                {currentValue.toFixed(1)}
                <span className="metric-unit">{config.unit}</span>
              </div>
              
              <div className="metric-status">
                <div 
                  className="status-dot"
                  style={{ backgroundColor: status.color }}
                ></div>
                <span className="status-text">
                  {language === 'ja' ? (
                    status.status === 'critical' ? '危険' : 
                    status.status === 'warning' ? '警告' : '正常'
                  ) : (
                    status.status.toUpperCase()
                  )}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="chart-container">
        {loading ? (
          <div className="chart-loading">
            <div className="pulse-dot"></div>
            {language === 'ja' ? 'データ取得中...' : 'Loading metrics...'}
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            {renderChart()}
          </ResponsiveContainer>
        )}
      </div>
      
      {!isProUser && (
        <div className="pro-upgrade">
          <Settings size={16} />
          <span>
            {language === 'ja' 
              ? 'プロプランで高度なチャート機能を解放' 
              : 'Upgrade to Pro for advanced chart features'}
          </span>
        </div>
      )}

      <style jsx>{`
        .metrics-chart {
          position: relative;
          background: rgba(106, 176, 245, 0.04);
          border: 0.5px solid rgba(106, 176, 245, 0.18);
          border-radius: 16px;
          padding: 24px;
          margin-bottom: 24px;
        }

        .metrics-glow {
          position: absolute;
          top: -140px;
          right: -100px;
          width: 500px;
          height: 500px;
          background: radial-gradient(ellipse, rgba(106, 176, 245, 0.08) 0%, transparent 70%);
          pointer-events: none;
          z-index: -1;
        }

        .metrics-empty {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 16px;
          padding: 64px 24px;
          color: rgba(245, 240, 250, 0.45);
          text-align: center;
        }

        .metrics-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 24px;
        }

        .metrics-title {
          font-family: 'Cormorant Garamond', serif;
          font-size: 24px;
          font-weight: 300;
          color: rgba(245, 240, 250, 0.92);
          margin: 0 0 4px 0;
        }

        .metrics-subtitle {
          font-family: 'Zen Kaku Gothic New', sans-serif;
          font-size: 14px;
          color: rgba(245, 240, 250, 0.45);
          margin: 0;
          font-style: italic;
        }

        .chart-controls {
          display: flex;
          gap: 12px;
        }

        .chart-type-selector {
          display: flex;
          background: rgba(245, 240, 250, 0.02);
          border: 0.5px solid rgba(245, 240, 250, 0.1);
          border-radius: 40px;
          padding: 2px;
        }

        .control-btn {
          background: none;
          border: none;
          padding: 8px 12px;
          border-radius: 40px;
          color: rgba(245, 240, 250, 0.45);
          cursor: pointer;
          transition: all 0.2s;
        }

        .control-btn.active {
          background: rgba(106, 176, 245, 0.2);
          color: #6ab0f5;
        }

        .control-btn:hover {
          color: rgba(245, 240, 250, 0.7);
        }

        .metrics-overview {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 16px;
          margin-bottom: 24px;
        }

        .metric-card {
          position: relative;
          padding: 16px;
          background: rgba(245, 240, 250, 0.02);
          border: 0.5px solid rgba(245, 240, 250, 0.08);
          border-radius: 12px;
          cursor: pointer;
          transition: all 0.3s;
          overflow: hidden;
        }

        .metric-card.active {
          background: rgba(var(--metric-color-rgb, 106, 176, 245), 0.06);
          border-color: rgba(var(--metric-color-rgb, 106, 176, 245), 0.25);
        }

        .metric-card.active::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          width: 2px;
          height: 100%;
          background: var(--metric-color);
          opacity: 0.6;
        }

        .metric-card:hover {
          background: rgba(245, 240, 250, 0.04);
          border-color: rgba(245, 240, 250, 0.15);
          transform: translateY(-1px);
        }

        .metric-header {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 12px;
          color: var(--metric-color);
        }

        .metric-name {
          font-size: 12px;
          font-weight: 500;
          flex: 1;
        }

        .visibility-toggle {
          background: none;
          border: none;
          color: rgba(245, 240, 250, 0.3);
          cursor: pointer;
          padding: 2px;
        }

        .metric-value {
          font-size: 24px;
          font-weight: 300;
          color: rgba(245, 240, 250, 0.92);
          margin-bottom: 8px;
          font-family: 'Space Mono', monospace;
        }

        .metric-unit {
          font-size: 14px;
          color: rgba(245, 240, 250, 0.45);
          margin-left: 4px;
        }

        .metric-status {
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .status-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          animation: pulse 2s infinite;
        }

        .status-text {
          font-family: 'Space Mono', monospace;
          font-size: 9px;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: rgba(245, 240, 250, 0.45);
        }

        .chart-container {
          background: rgba(245, 240, 250, 0.01);
          border: 0.5px solid rgba(245, 240, 250, 0.06);
          border-radius: 12px;
          padding: 16px;
          margin-bottom: 16px;
        }

        .chart-loading {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          height: 300px;
          color: rgba(245, 240, 250, 0.45);
        }

        .pulse-dot {
          width: 8px;
          height: 8px;
          background: #6ab0f5;
          border-radius: 50%;
          animation: pulse 2s infinite;
        }

        .chart-tooltip {
          background: rgba(11, 11, 15, 0.95);
          border: 0.5px solid rgba(245, 240, 250, 0.2);
          border-radius: 8px;
          padding: 12px;
          backdrop-filter: blur(8px);
        }

        .tooltip-time {
          font-family: 'Space Mono', monospace;
          font-size: 10px;
          color: rgba(245, 240, 250, 0.6);
          margin-bottom: 8px;
          text-align: center;
        }

        .tooltip-entry {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 4px;
        }

        .tooltip-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
        }

        .tooltip-label {
          font-size: 11px;
          color: rgba(245, 240, 250, 0.7);
          flex: 1;
        }

        .tooltip-value {
          font-family: 'Space Mono', monospace;
          font-size: 11px;
          color: rgba(245, 240, 250, 0.9);
          font-weight: 500;
        }

        .pro-upgrade {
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

        .pro-upgrade:hover {
          background: rgba(106, 176, 245, 0.1);
          border-color: rgba(106, 176, 245, 0.4);
        }

        @keyframes pulse {
          0%, 100% { opacity: 0.3; }
          50%      { opacity: 0.8; }
        }
      `}</style>
    </div>
  );
};

export default MetricsChart;