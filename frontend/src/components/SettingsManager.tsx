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
  onNavigate?: (page: 'dashboard' | 'live-dashboard' | 'user-management' | 'alerts' | 'streams' | 'keywords' | 'settings') => void;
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

  const getCategoryIcon = (category: string) => {
    switch (category.toLowerCase()) {
      case 'security': return <Shield className="w-4 h-4" />;
      case 'database': return <Database className="w-4 h-4" />;
      case 'alerts': return <Bell className="w-4 h-4" />;
      case 'monitoring': return <Monitor className="w-4 h-4" />;
      case 'audio processing': return <Radio className="w-4 h-4" />;
      default: return <Settings className="w-4 h-4" />;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'string': return 'text-blue-400 bg-blue-500/10 border-blue-500/20';
      case 'number': return 'text-green-400 bg-green-500/10 border-green-500/20';
      case 'boolean': return 'text-purple-400 bg-purple-500/10 border-purple-500/20';
      case 'json': return 'text-orange-400 bg-orange-500/10 border-orange-500/20';
      default: return 'text-slate-400 bg-slate-500/10 border-slate-500/20';
    }
  };

  const handleEditStart = (settingId: number, currentValue: string) => {
    setEditingSettings({ ...editingSettings, [settingId]: currentValue });
  };

  const handleEditSave = (settingId: number) => {
    const newValue = editingSettings[settingId];
    setSettings(settings.map(setting => 
      setting.id === settingId 
        ? { ...setting, value: newValue, updatedAt: new Date().toISOString(), updatedBy: { id: 1, username: 'current_user' } }
        : setting
    ));
    
    const newEditingSettings = { ...editingSettings };
    delete newEditingSettings[settingId];
    setEditingSettings(newEditingSettings);
  };

  const handleEditCancel = (settingId: number) => {
    const newEditingSettings = { ...editingSettings };
    delete newEditingSettings[settingId];
    setEditingSettings(newEditingSettings);
  };

  const handleResetToDefault = (settingId: number) => {
    setSettings(settings.map(setting => 
      setting.id === settingId 
        ? { ...setting, value: setting.defaultValue, updatedAt: new Date().toISOString(), updatedBy: { id: 1, username: 'current_user' } }
        : setting
    ));
  };

  const handleAddSetting = () => {
    const setting: Setting = {
      id: Date.now(),
      key: newSetting.key,
      value: newSetting.value,
      defaultValue: newSetting.value,
      type: newSetting.type,
      category: newSetting.category,
      description: newSetting.description,
      isRequired: newSetting.isRequired,
      isReadonly: false,
      updatedAt: new Date().toISOString(),
      updatedBy: { id: 1, username: 'current_user' }
    };
    
    setSettings([setting, ...settings]);
    setNewSetting({
      key: '',
      value: '',
      type: 'string',
      category: 'general',
      description: '',
      isRequired: false
    });
    setShowAddSetting(false);
  };

  const renderSettingValue = (setting: Setting) => {
    const isEditing = editingSettings.hasOwnProperty(setting.id);
    
    if (isEditing) {
      if (setting.type === 'boolean') {
        return (
          <select
            value={editingSettings[setting.id]}
            onChange={(e) => setEditingSettings({ ...editingSettings, [setting.id]: e.target.value })}
            className="px-3 py-1 bg-slate-900/50 border border-slate-600/50 rounded text-white focus:border-blue-500/50 focus:outline-none"
          >
            <option value="true">true</option>
            <option value="false">false</option>
          </select>
        );
      } else {
        return (
          <input
            type={setting.type === 'number' ? 'number' : 'text'}
            value={editingSettings[setting.id]}
            onChange={(e) => setEditingSettings({ ...editingSettings, [setting.id]: e.target.value })}
            className="px-3 py-1 bg-slate-900/50 border border-slate-600/50 rounded text-white focus:border-blue-500/50 focus:outline-none"
          />
        );
      }
    }
    
    return (
      <span className={`font-mono text-sm ${
        setting.value !== setting.defaultValue ? 'text-yellow-400' : 'text-slate-300'
      }`}>
        {setting.value}
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <div className="container mx-auto px-6 py-8">
        {/* Header */}
        <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-2xl p-6 mb-8">
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-xl flex items-center justify-center">
                <Settings className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">System Settings</h1>
                <p className="text-slate-300">Manage application configuration</p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              {/* Navigation Menu */}
              <nav className="hidden lg:flex items-center gap-2">
                <button 
                  onClick={() => onNavigate?.('dashboard')}
                  className="flex items-center gap-2 px-4 py-2 text-slate-300 hover:text-white hover:bg-slate-700/50 rounded-xl transition-all duration-200"
                >
                  <Activity className="w-4 h-4" />
                  Dashboard
                </button>
                <button 
                  onClick={() => onNavigate?.('user-management')}
                  className="flex items-center gap-2 px-4 py-2 text-slate-300 hover:text-white hover:bg-slate-700/50 rounded-xl transition-all duration-200"
                >
                  <Users className="w-4 h-4" />
                  Users
                </button>
                <button 
                  onClick={() => onNavigate?.('alerts')}
                  className="flex items-center gap-2 px-4 py-2 text-slate-300 hover:text-white hover:bg-slate-700/50 rounded-xl transition-all duration-200"
                >
                  <AlertTriangle className="w-4 h-4" />
                  Alerts
                </button>
                <button 
                  onClick={() => onNavigate?.('streams')}
                  className="flex items-center gap-2 px-4 py-2 text-slate-300 hover:text-white hover:bg-slate-700/50 rounded-xl transition-all duration-200"
                >
                  <Camera className="w-4 h-4" />
                  Streams
                </button>
                <button 
                  onClick={() => onNavigate?.('keywords')}
                  className="flex items-center gap-2 px-4 py-2 text-slate-300 hover:text-white hover:bg-slate-700/50 rounded-xl transition-all duration-200"
                >
                  <Hash className="w-4 h-4" />
                  Keywords
                </button>
                <button className="flex items-center gap-2 px-4 py-2 text-white bg-cyan-500/20 border border-cyan-500/30 rounded-xl">
                  <Settings className="w-4 h-4" />
                  Settings
                </button>
              </nav>

              <button
                onClick={() => setShowAddSetting(true)}
                className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-500 to-cyan-500 text-white rounded-xl hover:from-blue-600 hover:to-cyan-600 transition-all duration-200"
              >
                <Plus className="w-4 h-4" />
                Add Setting
              </button>
            </div>
          </div>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-300 text-sm">Total Settings</p>
                <p className="text-2xl font-bold text-white">{settingsStats.total}</p>
              </div>
              <Settings className="w-8 h-8 text-blue-400" />
            </div>
          </div>

          <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-300 text-sm">Modified</p>
                <p className="text-2xl font-bold text-yellow-400">{settingsStats.modified}</p>
              </div>
              <Edit2 className="w-8 h-8 text-yellow-400" />
            </div>
          </div>

          <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-300 text-sm">Required</p>
                <p className="text-2xl font-bold text-red-400">{settingsStats.required}</p>
              </div>
              <AlertTriangle className="w-8 h-8 text-red-400" />
            </div>
          </div>

          <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-300 text-sm">Read-only</p>
                <p className="text-2xl font-bold text-purple-400">{settingsStats.readonly}</p>
              </div>
              <Shield className="w-8 h-8 text-purple-400" />
            </div>
          </div>
        </div>

        {/* Filters and Search */}
        <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-xl p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="lg:col-span-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder="Search settings..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-slate-900/50 border border-slate-600/50 rounded-lg text-white placeholder-slate-400 focus:border-blue-500/50 focus:outline-none transition-colors"
                />
              </div>
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-4 py-2 bg-slate-900/50 border border-slate-600/50 rounded-lg text-white focus:border-blue-500/50 focus:outline-none transition-colors"
            >
              <option value="all">All Categories</option>
              {categories.map(category => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-4 py-2 bg-slate-900/50 border border-slate-600/50 rounded-lg text-white focus:border-blue-500/50 focus:outline-none transition-colors"
            >
              <option value="all">All Types</option>
              <option value="string">String</option>
              <option value="number">Number</option>
              <option value="boolean">Boolean</option>
              <option value="json">JSON</option>
            </select>
          </div>
        </div>

        {/* Settings Table */}
        <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-900/50">
                <tr>
                  <th className="px-6 py-4 text-left text-slate-300 font-medium">Setting</th>
                  <th className="px-6 py-4 text-left text-slate-300 font-medium">Category</th>
                  <th className="px-6 py-4 text-left text-slate-300 font-medium">Type</th>
                  <th className="px-6 py-4 text-left text-slate-300 font-medium">Value</th>
                  <th className="px-6 py-4 text-left text-slate-300 font-medium">Default</th>
                  <th className="px-6 py-4 text-left text-slate-300 font-medium">Status</th>
                  <th className="px-6 py-4 text-left text-slate-300 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredSettings.map((setting) => {
                  const isEditing = editingSettings.hasOwnProperty(setting.id);
                  return (
                    <tr key={setting.id} className="border-t border-slate-700/50 hover:bg-slate-700/30 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex flex-col">
                          <div className="flex items-center gap-2">
                            {getCategoryIcon(setting.category)}
                            <span className="text-white font-medium">{setting.key}</span>
                            {setting.isRequired && (
                              <span className="text-red-400 text-xs">*</span>
                            )}
                          </div>
                          <span className="text-slate-400 text-sm mt-1">
                            {setting.description}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-slate-300">{setting.category}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 rounded-lg text-xs font-medium border ${getTypeColor(setting.type)}`}>
                          {setting.type.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        {renderSettingValue(setting)}
                      </td>
                      <td className="px-6 py-4">
                        <span className="font-mono text-sm text-slate-400">
                          {setting.defaultValue}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          {setting.isReadonly && (
                            <span className="px-2 py-1 rounded-lg text-xs font-medium text-purple-400 bg-purple-500/10 border border-purple-500/20">
                              Read-only
                            </span>
                          )}
                          {setting.value !== setting.defaultValue && (
                            <span className="px-2 py-1 rounded-lg text-xs font-medium text-yellow-400 bg-yellow-500/10 border border-yellow-500/20">
                              Modified
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          {isEditing ? (
                            <>
                              <button
                                onClick={() => handleEditSave(setting.id)}
                                className="p-2 text-green-400 hover:text-green-300 hover:bg-green-500/10 rounded-lg transition-colors"
                              >
                                <Save className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleEditCancel(setting.id)}
                                className="p-2 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-colors"
                              >
                                ✕
                              </button>
                            </>
                          ) : (
                            <>
                              {!setting.isReadonly && (
                                <button
                                  onClick={() => handleEditStart(setting.id, setting.value)}
                                  className="p-2 text-slate-400 hover:text-white hover:bg-slate-700/50 rounded-lg transition-colors"
                                >
                                  <Edit2 className="w-4 h-4" />
                                </button>
                              )}
                              {setting.value !== setting.defaultValue && (
                                <button
                                  onClick={() => handleResetToDefault(setting.id)}
                                  className="p-2 text-slate-400 hover:text-blue-400 hover:bg-blue-500/10 rounded-lg transition-colors"
                                  title="Reset to default"
                                >
                                  <RotateCcw className="w-4 h-4" />
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Add Setting Modal */}
        {showAddSetting && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-slate-800 rounded-xl p-6 w-full max-w-md">
              <h3 className="text-xl font-bold text-white mb-4">Add New Setting</h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-slate-300 text-sm font-medium mb-2">
                    Setting Key
                  </label>
                  <input
                    type="text"
                    value={newSetting.key}
                    onChange={(e) => setNewSetting({...newSetting, key: e.target.value})}
                    className="w-full px-4 py-2 bg-slate-900/50 border border-slate-600/50 rounded-lg text-white focus:border-blue-500/50 focus:outline-none"
                    placeholder="e.g., app.feature.enabled"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 text-sm font-medium mb-2">
                    Value
                  </label>
                  <input
                    type="text"
                    value={newSetting.value}
                    onChange={(e) => setNewSetting({...newSetting, value: e.target.value})}
                    className="w-full px-4 py-2 bg-slate-900/50 border border-slate-600/50 rounded-lg text-white focus:border-blue-500/50 focus:outline-none"
                    placeholder="Setting value"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 text-sm font-medium mb-2">
                    Type
                  </label>
                  <select
                    value={newSetting.type}
                    onChange={(e) => setNewSetting({...newSetting, type: e.target.value as any})}
                    className="w-full px-4 py-2 bg-slate-900/50 border border-slate-600/50 rounded-lg text-white focus:border-blue-500/50 focus:outline-none"
                  >
                    <option value="string">String</option>
                    <option value="number">Number</option>
                    <option value="boolean">Boolean</option>
                    <option value="json">JSON</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 text-sm font-medium mb-2">
                    Category
                  </label>
                  <select
                    value={newSetting.category}
                    onChange={(e) => setNewSetting({...newSetting, category: e.target.value})}
                    className="w-full px-4 py-2 bg-slate-900/50 border border-slate-600/50 rounded-lg text-white focus:border-blue-500/50 focus:outline-none"
                  >
                    <option value="General">General</option>
                    <option value="Security">Security</option>
                    <option value="Database">Database</option>
                    <option value="Alerts">Alerts</option>
                    <option value="Monitoring">Monitoring</option>
                    <option value="Audio Processing">Audio Processing</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 text-sm font-medium mb-2">
                    Description
                  </label>
                  <textarea
                    value={newSetting.description}
                    onChange={(e) => setNewSetting({...newSetting, description: e.target.value})}
                    className="w-full px-4 py-2 bg-slate-900/50 border border-slate-600/50 rounded-lg text-white focus:border-blue-500/50 focus:outline-none"
                    placeholder="Setting description"
                    rows={3}
                  />
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="isRequired"
                    checked={newSetting.isRequired}
                    onChange={(e) => setNewSetting({...newSetting, isRequired: e.target.checked})}
                    className="w-4 h-4 rounded border-slate-600 bg-slate-900 text-blue-500 focus:ring-blue-500/20"
                  />
                  <label htmlFor="isRequired" className="text-slate-300 text-sm">
                    Required Setting
                  </label>
                </div>
              </div>

              <div className="flex items-center gap-3 mt-6">
                <button
                  onClick={handleAddSetting}
                  disabled={!newSetting.key.trim() || !newSetting.value.trim()}
                  className="flex-1 px-4 py-2 bg-gradient-to-r from-blue-500 to-cyan-500 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Add Setting
                </button>
                <button
                  onClick={() => setShowAddSetting(false)}
                  className="flex-1 px-4 py-2 bg-slate-700 text-white rounded-lg hover:bg-slate-600"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SettingsManager;