import React, { useState, useEffect } from 'react';
import { Search, Plus, Edit2, Save, RotateCcw, Activity, Users, AlertTriangle, Camera, Radio, Hash, Settings, Shield, Database, Bell, Monitor, Volume2, Mail, Clock, Sliders, Trash2, ChevronDown } from 'lucide-react';

interface Setting {
  settingId: string;
  key: string;
  value?: string;
  defaultValue?: string;
  description?: string;
  type: 'system' | 'security' | 'alert' | 'audit' | 'notification' | 'retention';
  dataType: 'string' | 'number' | 'boolean' | 'json' | 'array' | 'date';
  isEditable: boolean;
  isSecret: boolean;
  isActive: boolean;
  validationRules?: string;
  category?: string;
  sortOrder: number;
  metadata?: any;
  helpText?: string;
  createdById?: string;
  createdBy?: {
    userId: string;
    username: string;
    email: string;
  };
  updatedById?: string;
  updatedBy?: {
    userId: string;
    username: string;
    email: string;
  };
  createdAt: string;
  updatedAt: string;
}

interface Keyword {
  id: string;
  keyword: string;
  priority: 'warning' | 'critical';
  isActive: boolean;
}

interface SystemConfig {
  keywordSensitivity: number;
  emotionThreshold: number;
  emailNotifications: boolean;
  recipientEmails: string[];
  dataRetentionDays: number;
  keywords: Keyword[];
}

interface SettingsManagerProps {
  onNavigate?: (page: 'dashboard' | 'live-dashboard' | 'user-management' | 'alerts' | 'streams' | 'keywords' | 'settings' | 'logs') => void;
}

const SettingsManager: React.FC<SettingsManagerProps> = ({ onNavigate }) => {
  const [settings, setSettings] = useState<Setting[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [editingSettings, setEditingSettings] = useState<{ [key: number]: string }>({});
  const [showAddSetting, setShowAddSetting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [hasChanges, setHasChanges] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState<string | null>(null);
  const [showAddKeyword, setShowAddKeyword] = useState(false);
  
  // System configuration state
  const [config, setConfig] = useState<SystemConfig>({
    keywordSensitivity: 75,
    emotionThreshold: 60,
    emailNotifications: true,
    recipientEmails: ['admin@hawkear.com'],
    dataRetentionDays: 30,
    keywords: [
      { id: '1', keyword: 'threat', priority: 'critical', isActive: true },
      { id: '2', keyword: 'weapon', priority: 'critical', isActive: true },
      { id: '3', keyword: 'bomb', priority: 'critical', isActive: true },
      { id: '4', keyword: 'help', priority: 'warning', isActive: true },
      { id: '5', keyword: 'emergency', priority: 'critical', isActive: true }
    ]
  });
  
  const [newKeyword, setNewKeyword] = useState({ keyword: '', priority: 'warning' as 'warning' | 'critical' });
  const [editingKeyword, setEditingKeyword] = useState<string | null>(null);
  const [emailInput, setEmailInput] = useState('');
  const [newSetting, setNewSetting] = useState({
    key: '',
    value: '',
    type: 'string' as 'string' | 'number' | 'boolean' | 'json',
    category: 'general',
    description: '',
    isRequired: false
  });

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      
      if (!token) {
        console.error('No authentication token found');
        setLoading(false);
        return;
      }

      const response = await fetch('http://localhost:3002/api/settings', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success && data.data) {
          setSettings(data.data.data || data.data || []);
        } else {
          console.error('Failed to fetch settings:', data.message);
          setSettings([]);
        }
      } else {
        console.error('Failed to fetch settings:', response.statusText);
        setSettings([]);
      }
    } catch (error) {
      console.error('Error fetching settings:', error);
      setSettings([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  // Handle configuration changes
  const handleConfigChange = (key: keyof SystemConfig, value: any) => {
    setConfig(prev => ({ ...prev, [key]: value }));
    setHasChanges(true);
  };

  // Handle keyword management
  const handleAddKeyword = () => {
    if (!newKeyword.keyword.trim()) return;
    
    const keyword: Keyword = {
      id: Date.now().toString(),
      keyword: newKeyword.keyword.trim(),
      priority: newKeyword.priority,
      isActive: true
    };
    
    handleConfigChange('keywords', [...config.keywords, keyword]);
    setNewKeyword({ keyword: '', priority: 'warning' });
    setShowAddKeyword(false);
  };

  const handleDeleteKeyword = (id: string) => {
    handleConfigChange('keywords', config.keywords.filter(k => k.id !== id));
    setShowDeleteModal(null);
  };

  const handleEditKeyword = (id: string, field: 'keyword' | 'priority', value: string) => {
    const updated = config.keywords.map(k => 
      k.id === id ? { ...k, [field]: value } : k
    );
    handleConfigChange('keywords', updated);
  };

  // Handle email management
  const handleAddEmail = () => {
    const email = emailInput.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    
    if (email && emailRegex.test(email) && !config.recipientEmails.includes(email)) {
      handleConfigChange('recipientEmails', [...config.recipientEmails, email]);
      setEmailInput('');
    }
  };

  const handleRemoveEmail = (email: string) => {
    handleConfigChange('recipientEmails', config.recipientEmails.filter(e => e !== email));
  };

  // Save settings
  const handleSaveSettings = async () => {
    try {
      const token = localStorage.getItem('token');
      
      const response = await fetch('http://localhost:3002/api/settings/bulk', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(config)
      });

      if (response.ok) {
        setHasChanges(false);
        setShowSuccess(true);
        setTimeout(() => setShowSuccess(false), 3000);
      } else {
        console.error('Failed to save settings');
      }
    } catch (error) {
      console.error('Error saving settings:', error);
    }
  };

  const filteredSettings = settings.filter(setting => {
    const matchesSearch = setting.key.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         setting.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = categoryFilter === 'all' || setting.category === categoryFilter;
    const matchesType = typeFilter === 'all' || setting.dataType === typeFilter;
    
    return matchesSearch && matchesCategory && matchesType;
  });

  const categories = [...new Set(settings.map(s => s.category).filter(Boolean))];
  const settingsStats = {
    total: settings.length,
    modified: settings.filter(s => s.value !== s.defaultValue).length,
    editable: settings.filter(s => s.isEditable).length,
    active: settings.filter(s => s.isActive).length
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      {/* Success notification */}
      {showSuccess && (
        <div className="fixed top-4 right-4 z-50 bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg">
          ✅ Settings saved successfully!
        </div>
      )}

      {/* Page Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-white via-blue-200 to-cyan-300 bg-clip-text text-transparent mb-2">
              System Settings
            </h1>
            <p className="text-slate-400">Manage application configuration</p>
          </div>

          {/* Navigation */}
          <div className="flex items-center gap-4">
            <nav className="flex items-center gap-1 bg-slate-900/50 p-1 rounded-lg border border-slate-700/50">
              <button 
                onClick={() => onNavigate?.('dashboard')}
                className="px-3 py-2 text-slate-400 hover:text-white hover:bg-slate-700/50 rounded-md text-sm font-medium transition-all flex items-center gap-2"
              >
                <Activity className="w-4 h-4" />
                Dashboard
              </button>
              <button 
                onClick={() => onNavigate?.('user-management')}
                className="px-3 py-2 text-slate-400 hover:text-white hover:bg-slate-700/50 rounded-md text-sm font-medium transition-all flex items-center gap-2"
              >
                <Users className="w-4 h-4" />
                Users
              </button>
              <button 
                onClick={() => onNavigate?.('alerts')}
                className="px-3 py-2 text-slate-400 hover:text-white hover:bg-slate-700/50 rounded-md text-sm font-medium transition-all flex items-center gap-2"
              >
                <AlertTriangle className="w-4 h-4" />
                Alerts
              </button>
              <button 
                onClick={() => onNavigate?.('streams')}
                className="px-3 py-2 text-slate-400 hover:text-white hover:bg-slate-700/50 rounded-md text-sm font-medium transition-all flex items-center gap-2"
              >
                <Camera className="w-4 h-4" />
                Streams
              </button>
              <button 
                onClick={() => onNavigate?.('keywords')}
                className="px-3 py-2 text-slate-400 hover:text-white hover:bg-slate-700/50 rounded-md text-sm font-medium transition-all flex items-center gap-2"
              >
                <Hash className="w-4 h-4" />
                Keywords
              </button>
              <button className="px-3 py-2 bg-blue-600 text-white rounded-md text-sm font-medium flex items-center gap-2">
                <Settings className="w-4 h-4" />
                Settings
              </button>
              <button 
                onClick={() => onNavigate?.('logs')}
                className="px-3 py-2 text-slate-400 hover:text-white hover:bg-slate-700/50 rounded-md text-sm font-medium transition-all flex items-center gap-2"
              >
                <Monitor className="w-4 h-4" />
                Logs
              </button>
            </nav>

            <button
              onClick={handleSaveSettings}
              disabled={!hasChanges}
              className="px-4 py-2 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:from-green-600 hover:to-emerald-600 transition-all flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              Save Settings
            </button>
          </div>
        </div>
      </div>



      {/* Main Content */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        
        {/* AI Configuration Panel */}
        <div className="bg-slate-900/50 backdrop-blur-sm border border-slate-700/50 rounded-xl">
          <div className="p-6 border-b border-slate-700/50">
            <h2 className="text-xl font-semibold text-white flex items-center gap-3">
              <Volume2 className="w-5 h-5 text-blue-400" />
              AI Sensitivity Configuration
            </h2>
            <p className="text-slate-400 text-sm mt-2">Adjust AI model precision and recall settings</p>
          </div>
          
          <div className="p-6 space-y-6">
            {/* Keyword Detection Sensitivity */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <label className="text-white font-medium">Keyword Detection Sensitivity</label>
                <span className="text-blue-400 font-medium">{config.keywordSensitivity}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={config.keywordSensitivity}
                onChange={(e) => handleConfigChange('keywordSensitivity', parseInt(e.target.value))}
                className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer slider"
                style={{
                  background: `linear-gradient(to right, #3b82f6 0%, #3b82f6 ${config.keywordSensitivity}%, #374151 ${config.keywordSensitivity}%, #374151 100%)`
                }}
              />
              <p className="text-slate-400 text-xs mt-2">Higher values increase detection accuracy but may produce more false positives</p>
            </div>

            {/* Emotion Detection Threshold */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <label className="text-white font-medium">Emotion Detection Threshold</label>
                <span className="text-blue-400 font-medium">{config.emotionThreshold}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={config.emotionThreshold}
                onChange={(e) => handleConfigChange('emotionThreshold', parseInt(e.target.value))}
                className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer slider"
                style={{
                  background: `linear-gradient(to right, #10b981 0%, #10b981 ${config.emotionThreshold}%, #374151 ${config.emotionThreshold}%, #374151 100%)`
                }}
              />
              <p className="text-slate-400 text-xs mt-2">Minimum confidence level required to trigger emotion-based alerts</p>
            </div>
          </div>
        </div>

        {/* Notification Configuration */}
        <div className="bg-slate-900/50 backdrop-blur-sm border border-slate-700/50 rounded-xl">
          <div className="p-6 border-b border-slate-700/50">
            <h2 className="text-xl font-semibold text-white flex items-center gap-3">
              <Mail className="w-5 h-5 text-green-400" />
              Notification Control
            </h2>
            <p className="text-slate-400 text-sm mt-2">Manage email notifications and recipients</p>
          </div>
          
          <div className="p-6 space-y-6">
            {/* Email Notifications Toggle */}
            <div className="flex items-center justify-between">
              <div>
                <label className="text-white font-medium">Enable Email Notifications</label>
                <p className="text-slate-400 text-xs mt-1">Send alerts via email to configured recipients</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.emailNotifications}
                  onChange={(e) => handleConfigChange('emailNotifications', e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-500"></div>
              </label>
            </div>

            {/* Email Recipients */}
            <div>
              <label className="text-white font-medium block mb-3">Notification Recipients</label>
              
              {/* Add Email Input */}
              <div className="flex gap-2 mb-3">
                <input
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleAddEmail()}
                  placeholder="Enter email address"
                  className="flex-1 px-3 py-2 bg-slate-800/50 border border-slate-600/50 rounded-lg text-white text-sm focus:border-blue-500/50 focus:outline-none"
                />
                <button
                  onClick={handleAddEmail}
                  className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm transition-colors"
                >
                  Add
                </button>
              </div>

              {/* Email List */}
              <div className="space-y-2">
                {config.recipientEmails.map((email, index) => (
                  <div key={index} className="flex items-center justify-between bg-slate-800/50 px-3 py-2 rounded-lg">
                    <span className="text-slate-300 text-sm">{email}</span>
                    <button
                      onClick={() => handleRemoveEmail(email)}
                      className="text-red-400 hover:text-red-300 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
              <p className="text-slate-400 text-xs mt-2">Use comma-separated format for bulk entry</p>
            </div>
          </div>
        </div>

        {/* Data Retention Policy */}
        <div className="bg-slate-900/50 backdrop-blur-sm border border-slate-700/50 rounded-xl">
          <div className="p-6 border-b border-slate-700/50">
            <h2 className="text-xl font-semibold text-white flex items-center gap-3">
              <Clock className="w-5 h-5 text-purple-400" />
              Data Retention Policy
            </h2>
            <p className="text-slate-400 text-sm mt-2">Configure automatic data purging schedule</p>
          </div>
          
          <div className="p-6">
            <label className="text-white font-medium block mb-3">Data Retention Period</label>
            <select
              value={config.dataRetentionDays}
              onChange={(e) => handleConfigChange('dataRetentionDays', parseInt(e.target.value))}
              className="w-full px-4 py-3 bg-slate-800/50 border border-slate-600/50 rounded-lg text-white focus:border-purple-500/50 focus:outline-none"
            >
              <option value={7}>7 Days</option>
              <option value={14}>14 Days</option>
              <option value={30}>30 Days</option>
              <option value={60}>60 Days</option>
              <option value={90}>90 Days</option>
              <option value={180}>6 Months</option>
              <option value={365}>1 Year</option>
            </select>
            <div className="mt-4 p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg">
              <p className="text-amber-400 text-xs">
                ⚠️ <strong>Warning:</strong> Data older than the selected retention period will be permanently deleted. This action is irreversible.
              </p>
            </div>
          </div>
        </div>

        {/* Custom Keywords Management */}
        <div className="bg-slate-900/50 backdrop-blur-sm border border-slate-700/50 rounded-xl">
          <div className="p-6 border-b border-slate-700/50">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-semibold text-white flex items-center gap-3">
                  <Hash className="w-5 h-5 text-yellow-400" />
                  Custom Keywords Management
                </h2>
                <p className="text-slate-400 text-sm mt-2">Add and manage detection keywords with priority levels</p>
              </div>
              <button
                onClick={() => setShowAddKeyword(true)}
                className="px-3 py-2 bg-yellow-500 hover:bg-yellow-600 text-slate-900 rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                Add Keyword
              </button>
            </div>
          </div>
          
          <div className="p-6">
            <div className="space-y-3 max-h-64 overflow-y-auto">
              {config.keywords.map((keyword) => (
                <div key={keyword.id} className="flex items-center gap-3 p-3 bg-slate-800/50 rounded-lg">
                  {editingKeyword === keyword.id ? (
                    <>
                      <input
                        type="text"
                        value={keyword.keyword}
                        onChange={(e) => handleEditKeyword(keyword.id, 'keyword', e.target.value)}
                        className="flex-1 px-3 py-2 bg-slate-700/50 border border-slate-600/50 rounded text-white text-sm focus:border-yellow-500/50 focus:outline-none"
                      />
                      <select
                        value={keyword.priority}
                        onChange={(e) => handleEditKeyword(keyword.id, 'priority', e.target.value)}
                        className="px-3 py-2 bg-slate-700/50 border border-slate-600/50 rounded text-white text-sm focus:border-yellow-500/50 focus:outline-none"
                      >
                        <option value="warning">Warning</option>
                        <option value="critical">Critical</option>
                      </select>
                      <button
                        onClick={() => setEditingKeyword(null)}
                        className="p-2 text-green-400 hover:text-green-300"
                      >
                        <Save className="w-4 h-4" />
                      </button>
                    </>
                  ) : (
                    <>
                      <span className="flex-1 text-white">{keyword.keyword}</span>
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        keyword.priority === 'critical' 
                          ? 'bg-red-500/10 text-red-400 border border-red-500/20' 
                          : 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20'
                      }`}>
                        {keyword.priority.toUpperCase()}
                      </span>
                      <button
                        onClick={() => setEditingKeyword(keyword.id)}
                        className="p-1 text-slate-400 hover:text-white transition-colors"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setShowDeleteModal(keyword.id)}
                        className="p-1 text-red-400 hover:text-red-300 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Add Keyword Modal */}
      {showAddKeyword && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-slate-900 border border-slate-700 rounded-xl p-6 w-full max-w-md">
            <h3 className="text-xl font-semibold text-white mb-4">Add New Keyword</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-slate-300 text-sm font-medium mb-2">Keyword</label>
                <input
                  type="text"
                  value={newKeyword.keyword}
                  onChange={(e) => setNewKeyword({ ...newKeyword, keyword: e.target.value })}
                  placeholder="Enter keyword"
                  className="w-full px-4 py-3 bg-slate-800/50 border border-slate-600/50 rounded-lg text-white focus:border-yellow-500/50 focus:outline-none"
                />
              </div>
              
              <div>
                <label className="block text-slate-300 text-sm font-medium mb-2">Priority Level</label>
                <select
                  value={newKeyword.priority}
                  onChange={(e) => setNewKeyword({ ...newKeyword, priority: e.target.value as 'warning' | 'critical' })}
                  className="w-full px-4 py-3 bg-slate-800/50 border border-slate-600/50 rounded-lg text-white focus:border-yellow-500/50 focus:outline-none"
                >
                  <option value="warning">Warning</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-3 mt-6">
              <button
                onClick={handleAddKeyword}
                disabled={!newKeyword.keyword.trim()}
                className="flex-1 px-4 py-2 bg-gradient-to-r from-yellow-500 to-amber-500 text-slate-900 rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Add Keyword
              </button>
              <button
                onClick={() => setShowAddKeyword(false)}
                className="flex-1 px-4 py-2 bg-slate-700 text-white rounded-lg hover:bg-slate-600"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-slate-900 border border-slate-700 rounded-xl p-6 w-full max-w-md">
            <h3 className="text-xl font-semibold text-white mb-4">Confirm Deletion</h3>
            <p className="text-slate-400 mb-6">
              Are you sure you want to delete this keyword? This action cannot be undone.
            </p>
            
            <div className="flex items-center gap-3">
              <button
                onClick={() => handleDeleteKeyword(showDeleteModal)}
                className="flex-1 px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg"
              >
                Delete
              </button>
              <button
                onClick={() => setShowDeleteModal(null)}
                className="flex-1 px-4 py-2 bg-slate-700 text-white rounded-lg hover:bg-slate-600"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SettingsManager;