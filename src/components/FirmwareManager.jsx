import React, { useState, useEffect } from 'react';
import { 
  Download, 
  Upload, 
  Package, 
  CheckCircle, 
  XCircle, 
  Clock, 
  AlertTriangle,
  Zap,
  Shield,
  GitBranch,
  Play,
  Pause,
  RefreshCw,
  Lock
} from 'lucide-react';
import { checkEntitlements } from '../lib/revenuecat';
import { collection, addDoc, query, where, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';

const FirmwareManager = ({ user, devices = [] }) => {
  const [isPro, setIsPro] = useState(false);
  const [language, setLanguage] = useState('en');
  const [deployments, setDeployments] = useState([]);
  const [selectedDevices, setSelectedDevices] = useState([]);
  const [firmwareFile, setFirmwareFile] = useState(null);
  const [deploymentStatus, setDeploymentStatus] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);

  useEffect(() => {
    checkEntitlements().then(setIsPro);
  }, []);

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'firmware_deployments'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const deploymentsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate()
      }));
      setDeployments(deploymentsData);
    });

    return () => unsubscribe();
  }, [user]);

  const translations = {
    en: {
      title: 'Firmware Manager',
      subtitle: 'OTA updates and version control',
      uploadFirmware: 'Upload Firmware',
      selectDevices: 'Select Devices',
      deployUpdate: 'Deploy Update',
      recentDeployments: 'Recent Deployments',
      version: 'Version',
      status: 'Status',
      devices: 'Devices',
      progress: 'Progress',
      pending: 'Pending',
      deploying: 'Deploying',
      completed: 'Completed',
      failed: 'Failed',
      rollback: 'Rollback',
      pause: 'Pause',
      resume: 'Resume',
      selectAll: 'Select All',
      deselectAll: 'Deselect All',
      proRequired: 'Pro subscription required',
      upgradePrompt: 'Upgrade to Pro for OTA updates',
      noDeployments: 'No deployments yet',
      dragDrop: 'Drag & drop firmware file or click to browse',
      fileSelected: 'File selected',
      deploymentStarted: 'Deployment started',
      selectDevicesFirst: 'Please select devices first'
    },
    ja: {
      title: 'ファームウェア管理',
      subtitle: 'OTAアップデートとバージョン管理',
      uploadFirmware: 'ファームウェアアップロード',
      selectDevices: 'デバイス選択',
      deployUpdate: 'アップデート配信',
      recentDeployments: '最近の配信',
      version: 'バージョン',
      status: 'ステータス',
      devices: 'デバイス',
      progress: '進行状況',
      pending: '待機中',
      deploying: '配信中',
      completed: '完了',
      failed: '失敗',
      rollback: 'ロールバック',
      pause: '一時停止',
      resume: '再開',
      selectAll: 'すべて選択',
      deselectAll: 'すべて解除',
      proRequired: 'Proサブスクリプションが必要',
      upgradePrompt: 'OTAアップデートにはProへのアップグレードが必要',
      noDeployments: 'まだ配信がありません',
      dragDrop: 'ファームウェアファイルをドラッグ&ドロップまたはクリックして選択',
      fileSelected: 'ファイルが選択されました',
      deploymentStarted: '配信を開始しました',
      selectDevicesFirst: '最初にデバイスを選択してください'
    }
  };

  const t = translations[language];

  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    if (file && (file.name.endsWith('.bin') || file.name.endsWith('.hex'))) {
      setFirmwareFile(file);
    }
  };

  const handleDeviceSelect = (deviceId) => {
    setSelectedDevices(prev => {
      if (prev.includes(deviceId)) {
        return prev.filter(id => id !== deviceId);
      } else {
        return [...prev, deviceId];
      }
    });
  };

  const handleSelectAll = () => {
    if (selectedDevices.length === devices.length) {
      setSelectedDevices([]);
    } else {
      setSelectedDevices(devices.map(d => d.id));
    }
  };

  const handleDeployment = async () => {
    if (!isPro) {
      setShowUpgradeModal(true);
      return;
    }

    if (!firmwareFile || selectedDevices.length === 0) {
      alert(t.selectDevicesFirst);
      return;
    }

    setLoading(true);
    try {
      const deployment = {
        userId: user.uid,
        firmwareName: firmwareFile.name,
        firmwareSize: firmwareFile.size,
        targetDevices: selectedDevices,
        status: 'pending',
        progress: 0,
        createdAt: new Date(),
        startedAt: null,
        completedAt: null
      };

      await addDoc(collection(db, 'firmware_deployments'), deployment);
      
      setDeploymentStatus(t.deploymentStarted);
      setFirmwareFile(null);
      setSelectedDevices([]);
      
      setTimeout(() => setDeploymentStatus(null), 3000);
    } catch (error) {
      console.error('Deployment failed:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'pending': return <Clock className="w-4 h-4 text-yellow-400" />;
      case 'deploying': return <RefreshCw className="w-4 h-4 text-blue-400 animate-spin" />;
      case 'completed': return <CheckCircle className="w-4 h-4 text-green-400" />;
      case 'failed': return <XCircle className="w-4 h-4 text-red-400" />;
      default: return <Clock className="w-4 h-4 text-gray-400" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending': return 'yellow';
      case 'deploying': return 'blue';
      case 'completed': return 'green';
      case 'failed': return 'red';
      default: return 'gray';
    }
  };

  return (
    <div className="space-y-8">
      {/* Background Glow */}
      <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-gradient-radial from-blue-500/6 to-transparent pointer-events-none"></div>
      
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
            
            {/* Pro Badge */}
            {isPro ? (
              <div className="flex items-center gap-2 px-3 py-1.5 bg-green-500/10 border border-green-500/20 rounded-full">
                <Shield className="w-3 h-3 text-green-400" />
                <span className="text-xs font-mono text-green-400">PRO ACTIVE</span>
              </div>
            ) : (
              <button
                onClick={() => setShowUpgradeModal(true)}
                className="flex items-center gap-2 px-3 py-1.5 bg-amber-500/10 border border-amber-500/20 rounded-full hover:bg-amber-500/20 transition-all"
              >
                <Zap className="w-3 h-3 text-amber-400" />
                <span className="text-xs font-mono text-amber-400">UPGRADE</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Deployment Section */}
      <div className="grid lg:grid-cols-2 gap-8">
        {/* Upload & Deploy */}
        <div className="space-y-6">
          {/* Firmware Upload */}
          <div className="relative overflow-hidden bg-surface/50 border border-cyan-500/20 rounded-xl p-6">
            <div className="absolute top-0 left-0 w-0.5 h-full bg-gradient-to-b from-cyan-400 to-blue-400 opacity-40"></div>
            
            <h3 className="text-lg font-light text-primary mb-4">{t.uploadFirmware}</h3>
            
            <div 
              className={`relative border-2 border-dashed rounded-xl p-8 text-center transition-all ${
                firmwareFile 
                  ? 'border-green-500/40 bg-green-500/5' 
                  : 'border-cyan-500/20 bg-cyan-500/5 hover:border-cyan-500/40'
              }`}
              onClick={() => document.getElementById('firmware-upload').click()}
            >
              <input
                id="firmware-upload"
                type="file"
                accept=".bin,.hex"
                onChange={handleFileSelect}
                className="hidden"
              />
              
              {firmwareFile ? (
                <div className="space-y-2">
                  <Package className="w-8 h-8 text-green-400 mx-auto" />
                  <p className="text-green-400 font-medium">{t.fileSelected}</p>
                  <p className="text-xs text-secondary">{firmwareFile.name}</p>
                  <p className="text-xs text-hint">{(firmwareFile.size / 1024 / 1024).toFixed(2)} MB</p>
                </div>
              ) : (
                <div className="space-y-2">
                  <Upload className="w-8 h-8 text-cyan-400 mx-auto" />
                  <p className="text-cyan-400">{t.dragDrop}</p>
                  <p className="text-xs text-hint">Supported: .bin, .hex files</p>
                </div>
              )}
            </div>
          </div>
          
          {/* Device Selection */}
          <div className="relative overflow-hidden bg-surface/50 border border-cyan-500/20 rounded-xl p-6">
            <div className="absolute top-0 left-0 w-0.5 h-full bg-gradient-to-b from-cyan-400 to-blue-400 opacity-40"></div>
            
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-light text-primary">{t.selectDevices}</h3>
              <button
                onClick={handleSelectAll}
                className="px-3 py-1 bg-cyan-500/10 border border-cyan-500/20 rounded-full text-xs font-mono uppercase tracking-wider text-cyan-400 hover:bg-cyan-500/20 transition-all"
              >
                {selectedDevices.length === devices.length ? t.deselectAll : t.selectAll}
              </button>
            </div>
            
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {devices.map((device) => (
                <label
                  key={device.id}
                  className="flex items-center gap-3 p-3 bg-surface/30 border border-cyan-500/10 rounded-lg hover:bg-cyan-500/5 cursor-pointer transition-all"
                >
                  <input
                    type="checkbox"
                    checked={selectedDevices.includes(device.id)}
                    onChange={() => handleDeviceSelect(device.id)}
                    className="w-4 h-4 text-cyan-500 bg-transparent border-2 border-cyan-500/30 rounded focus:ring-cyan-500/20"
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-primary font-medium">{device.name}</span>
                      <span className={`inline-flex w-2 h-2 rounded-full ${
                        device.status === 'online' ? 'bg-green-400' :
                        device.status === 'warning' ? 'bg-yellow-400' :
                        device.status === 'error' ? 'bg-red-400' : 'bg-gray-400'
                      }`}></span>
                    </div>
                    <p className="text-xs text-secondary">{device.model} • v{device.firmwareVersion}</p>
                  </div>
                </label>
              ))}
            </div>
            
            <div className="mt-4 pt-4 border-t border-cyan-500/10">
              <p className="text-xs text-hint">
                {selectedDevices.length} / {devices.length} {t.devices}
              </p>
            </div>
          </div>
          
          {/* Deploy Button */}
          <button
            onClick={handleDeployment}
            disabled={loading || !firmwareFile || selectedDevices.length === 0}
            className={`w-full flex items-center justify-center gap-3 px-6 py-4 rounded-xl font-medium transition-all ${
              !isPro
                ? 'bg-amber-500/10 border border-amber-500/20 text-amber-400 hover:bg-amber-500/20'
                : loading || !firmwareFile || selectedDevices.length === 0
                ? 'bg-gray-500/10 border border-gray-500/20 text-gray-400 cursor-not-allowed'
                : 'bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/20 hover:border-cyan-500/50'
            }`}
          >
            {loading ? (
              <RefreshCw className="w-5 h-5 animate-spin" />
            ) : !isPro ? (
              <>
                <Lock className="w-5 h-5" />
                <span>{t.proRequired}</span>
              </>
            ) : (
              <>
                <Download className="w-5 h-5" />
                <span>{t.deployUpdate}</span>
              </>
            )}
          </button>
          
          {deploymentStatus && (
            <div className="p-4 bg-green-500/10 border border-green-500/20 rounded-lg">
              <p className="text-green-400 text-sm">{deploymentStatus}</p>
            </div>
          )}
        </div>
        
        {/* Recent Deployments */}
        <div className="relative overflow-hidden bg-surface/50 border border-cyan-500/20 rounded-xl p-6">
          <div className="absolute top-0 left-0 w-0.5 h-full bg-gradient-to-b from-cyan-400 to-blue-400 opacity-40"></div>
          
          <h3 className="text-lg font-light text-primary mb-6">{t.recentDeployments}</h3>
          
          {deployments.length > 0 ? (
            <div className="space-y-4">
              {deployments.slice(0, 5).map((deployment) => (
                <div
                  key={deployment.id}
                  className="p-4 bg-surface/30 border border-cyan-500/10 rounded-lg"
                >
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        {getStatusIcon(deployment.status)}
                        <span className="font-medium text-primary">{deployment.firmwareName}</span>
                      </div>
                      <p className="text-xs text-secondary">
                        {deployment.targetDevices?.length || 0} {t.devices} • 
                        {deployment.createdAt?.toLocaleString()}
                      </p>
                    </div>
                    
                    <span className={`px-2 py-1 rounded-full text-xs font-mono uppercase tracking-wider bg-${getStatusColor(deployment.status)}-500/10 text-${getStatusColor(deployment.status)}-400 border border-${getStatusColor(deployment.status)}-500/20`}>
                      {t[deployment.status] || deployment.status}
                    </span>
                  </div>
                  
                  {deployment.status === 'deploying' && (
                    <div className="mt-3">
                      <div className="flex justify-between text-xs text-secondary mb-1">
                        <span>{t.progress}</span>
                        <span>{deployment.progress || 0}%</span>
                      </div>
                      <div className="w-full bg-cyan-500/10 rounded-full h-1.5">
                        <div 
                          className="bg-cyan-500 h-1.5 rounded-full transition-all"
                          style={{ width: `${deployment.progress || 0}%` }}
                        ></div>
                      </div>
                    </div>
                  )}
                  
                  {(deployment.status === 'deploying' || deployment.status === 'completed') && (
                    <div className="flex gap-2 mt-3">
                      <button className="flex items-center gap-1 px-2 py-1 bg-red-500/10 border border-red-500/20 rounded text-xs text-red-400 hover:bg-red-500/20 transition-all">
                        <GitBranch className="w-3 h-3" />
                        {t.rollback}
                      </button>
                      
                      {deployment.status === 'deploying' && (
                        <button className="flex items-center gap-1 px-2 py-1 bg-yellow-500/10 border border-yellow-500/20 rounded text-xs text-yellow-400 hover:bg-yellow-500/20 transition-all">
                          <Pause className="w-3 h-3" />
                          {t.pause}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Package className="w-12 h-12 text-cyan-400/30 mx-auto mb-3" />
              <p className="text-secondary">{t.noDeployments}</p>
            </div>
          )}
        </div>
      </div>
      
      {/* Upgrade Modal */}
      {showUpgradeModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-background border border-cyan-500/20 rounded-xl p-6 max-w-md w-full">
            <div className="text-center space-y-4">
              <div className="w-16 h-16 bg-amber-500/10 border border-amber-500/20 rounded-full flex items-center justify-center mx-auto">
                <Lock className="w-8 h-8 text-amber-400" />
              </div>
              
              <h3 className="text-xl font-light text-primary">{t.proRequired}</h3>
              <p className="text-secondary">{t.upgradePrompt}</p>
              
              <div className="flex gap-3 pt-4">
                <button
                  onClick={() => setShowUpgradeModal(false)}
                  className="flex-1 px-4 py-2 bg-surface border border-cyan-500/20 rounded-lg text-secondary hover:bg-cyan-500/5 transition-all"
                >
                  Cancel
                </button>
                <button className="flex-1 px-4 py-2 bg-cyan-500/10 border border-cyan-500/30 rounded-lg text-cyan-400 hover:bg-cyan-500/20 transition-all">
                  Upgrade Now
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FirmwareManager;