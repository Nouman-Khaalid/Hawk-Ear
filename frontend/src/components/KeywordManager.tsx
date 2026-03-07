import React, { useState, useEffect } from 'react';
import {
  Hash,
  Plus,
  Search,
  Filter,
  Edit2,
  Trash2,
  Power,
  Download,
  Activity,
  AlertTriangle,
  Radio,
  Eye,
  X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface SecurityKeyword {
  keywordId: string;
  keyword: string;
  description?: string;
  category: 'threat_indicator' | 'sensitive_data' | 'compliance_violation' | 'behavioral_pattern' | 'system_command' | 'custom';
  severity: 'low' | 'medium' | 'high' | 'critical';
  isActive: boolean;
  isRegex: boolean;
  caseSensitive: boolean;
  wholeWordOnly: boolean;
  autoCreateAlert: boolean;
  alertPriority?: string;
  alertMetadata?: any;
  contextTags?: string[];
  source?: string;
  referenceUrl?: string;
  matchCount: number;
  lastMatchedAt?: string;
  expiresAt?: string;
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

interface KeywordManagerProps {
  // Remove onNavigate prop as we're using Layout component now
}

const KeywordManager: React.FC<KeywordManagerProps> = () => {
  const { user } = useAuth();
  const [keywords, setKeywords] = useState<SecurityKeyword[]>([]);
  const [filteredKeywords, setFilteredKeywords] = useState<SecurityKeyword[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showAddKeyword, setShowAddKeyword] = useState(false);
  const [selectedKeyword, setSelectedKeyword] = useState<SecurityKeyword | null>(null);

  const fetchKeywords = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      
      if (!token) {
        console.error('No authentication token found');
        setLoading(false);
        return;
      }

      const response = await fetch('http://127.0.0.1:3002/api/keywords', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success && data.data) {
          setKeywords(data.data.data || data.data || []);
        } else {
          console.error('Failed to fetch keywords:', data.message);
          setKeywords([]);
        }
      } else {
        console.error('Failed to fetch keywords:', response.statusText);
        setKeywords([]);
      }
    } catch (error) {
      console.error('Error fetching keywords:', error);
      setKeywords([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchKeywords();
  }, []);

  // Filter keywords based on search and filters
  useEffect(() => {
    let filtered = keywords.filter(keyword => {
      const matchesSearch = keyword.keyword.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           keyword.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           keyword.description?.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesCategory = categoryFilter === 'all' || keyword.category === categoryFilter;
      const matchesPriority = priorityFilter === 'all' || keyword.severity === priorityFilter;
      const matchesStatus = statusFilter === 'all' || 
                          (statusFilter === 'active' && keyword.isActive) ||
                          (statusFilter === 'inactive' && !keyword.isActive);
      
      return matchesSearch && matchesCategory && matchesPriority && matchesStatus;
    });
    
    setFilteredKeywords(filtered);
  }, [keywords, searchTerm, categoryFilter, priorityFilter, statusFilter]);

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical':
        return 'bg-red-500/20 text-red-400 border-red-500/30';
      case 'high':
        return 'bg-orange-500/20 text-orange-400 border-orange-500/30';
      case 'medium':
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'low':
        return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      default:
        return 'bg-slate-500/20 text-slate-400 border-slate-500/30';
    }
  };

  const handleExportCSV = () => {
    const headers = ['Keyword', 'Category', 'Severity', 'Status', 'Regex', 'Auto Alert', 'Match Count', 'Last Matched', 'Created At'];
    const rows = filteredKeywords.map(k => [
      k.keyword,
      k.category,
      k.severity,
      k.isActive ? 'Active' : 'Inactive',
      k.isRegex ? 'Yes' : 'No',
      k.autoCreateAlert ? 'Yes' : 'No',
      k.matchCount,
      k.lastMatchedAt ? new Date(k.lastMatchedAt).toISOString() : '',
      new Date(k.createdAt).toISOString(),
    ]);
    const csvContent = [headers, ...rows].map(row => row.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `keywords_export_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleAddKeyword = (keyword: string, category: SecurityKeyword['category'], severity: SecurityKeyword['severity']) => {
    const newKeyword: SecurityKeyword = {
      keywordId: crypto.randomUUID(),
      keyword,
      category,
      severity,
      isActive: true,
      isRegex: false,
      caseSensitive: false,
      wholeWordOnly: false,
      autoCreateAlert: severity === 'critical' || severity === 'high',
      matchCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setKeywords(prev => [newKeyword, ...prev]);
    setShowAddKeyword(false);
  };

  // Statistics
  const keywordStats = {
    total: keywords.length,
    active: keywords.filter(k => k.isActive).length,
    critical: keywords.filter(k => k.severity === 'critical').length,
    regex: keywords.filter(k => k.isRegex).length
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      {/* Page Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-white via-blue-200 to-cyan-300 bg-clip-text text-transparent mb-2">
              Keyword Management
            </h1>
            <p className="text-slate-400 text-lg">Monitor and manage security keywords for enhanced threat detection</p>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setShowAddKeyword(true)}
              className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white rounded-xl font-medium transition-all duration-200 shadow-lg shadow-blue-500/25"
            >
              <Plus className="w-5 h-5" />
              Add Keyword
            </button>
            <button
              onClick={handleExportCSV}
              className="flex items-center gap-2 px-4 py-3 bg-slate-800/50 hover:bg-slate-700/50 text-slate-300 hover:text-white rounded-xl transition-all duration-200 border border-slate-600/30"
            >
              <Download className="w-5 h-5" />
              Export
            </button>
          </div>
        </div>
      </div>

      {/* Enhanced Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center">
              <Hash className="w-6 h-6 text-white" />
            </div>
          </div>
          <div>
            <h3 className="text-3xl font-bold text-white mb-1">{keywordStats.total}</h3>
            <p className="text-slate-400 font-medium">Total Keywords</p>
            <p className="text-xs text-slate-500 mt-1">All configured keywords</p>
          </div>
        </div>

        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-xl flex items-center justify-center">
              <Activity className="w-6 h-6 text-white" />
            </div>
            <div className="text-green-400 text-sm font-medium">
              {Math.round((keywordStats.active / keywordStats.total) * 100)}% active
            </div>
          </div>
          <div>
            <h3 className="text-3xl font-bold text-white mb-1">{keywordStats.active}</h3>
            <p className="text-slate-400 font-medium">Active Keywords</p>
            <p className="text-xs text-slate-500 mt-1">Currently monitoring</p>
          </div>
        </div>

        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-red-600 rounded-xl flex items-center justify-center">
              <AlertTriangle className="w-6 h-6 text-white" />
            </div>
          </div>
          <div>
            <h3 className="text-3xl font-bold text-white mb-1">{keywordStats.critical}</h3>
            <p className="text-slate-400 font-medium">Critical Keywords</p>
            <p className="text-xs text-slate-500 mt-1">High priority alerts</p>
          </div>
        </div>

        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl flex items-center justify-center">
              <Eye className="w-6 h-6 text-white" />
            </div>
          </div>
          <div>
            <h3 className="text-3xl font-bold text-white mb-1">{keywordStats.regex}</h3>
            <p className="text-slate-400 font-medium">Regex Patterns</p>
            <p className="text-xs text-slate-500 mt-1">Advanced matching</p>
          </div>
        </div>
      </div>

      {/* Enhanced Main Content */}
      <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
        {/* Enhanced Filters and Search */}
        <div className="flex flex-col lg:flex-row gap-4 mb-6">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search keywords by name or category..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-12 pr-4 py-3 w-full bg-slate-700/50 border border-slate-600/50 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
          
          <div className="flex gap-4">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-4 py-3 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500 min-w-[140px]"
            >
              <option value="all">All Categories</option>
              <option value="Violence">Violence</option>
              <option value="Emergency">Emergency</option>
              <option value="Security">Security</option>
              <option value="General">General</option>
            </select>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="px-4 py-3 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500 min-w-[120px]"
            >
              <option value="all">All Priorities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-3 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500 min-w-[120px]"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>

        {/* Enhanced Keywords Grid */}
        <div className="grid gap-4">
          {filteredKeywords.length === 0 ? (
            <div className="text-center py-12">
              <Hash className="w-16 h-16 text-slate-600 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-slate-300 mb-2">No keywords found</h3>
              <p className="text-slate-500">Try adjusting your search filters or add new keywords</p>
            </div>
          ) : (
            filteredKeywords.map((keyword) => (
              <div key={keyword.keywordId} className="bg-slate-700/30 border border-slate-600/30 rounded-xl p-6 hover:bg-slate-700/50 transition-all duration-200">
                <div className="flex items-center justify-between">
                  {/* Keyword Info */}
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${keyword.isActive ? 'bg-green-500/20 border border-green-500/30' : 'bg-slate-600/30 border border-slate-500/30'}`}>
                      {keyword.isRegex ? <Radio className="w-6 h-6 text-purple-400" /> : <Hash className={`w-6 h-6 ${keyword.isActive ? 'text-green-400' : 'text-slate-400'}`} />}
                    </div>
                    
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-xl font-bold text-white font-mono">{keyword.keyword}</h3>
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${getPriorityColor(keyword.severity)}`}>
                          {keyword.severity.toUpperCase()}
                        </span>
                        <span className="px-3 py-1 bg-slate-600/50 text-slate-300 rounded-full text-sm font-medium">
                          {keyword.category.replace('_', ' ').toUpperCase()}
                        </span>
                        {keyword.isRegex && (
                          <span className="px-3 py-1 bg-purple-500/20 text-purple-400 border border-purple-500/30 rounded-full text-sm font-medium">
                            REGEX
                          </span>
                        )}
                      </div>
                      
                      {keyword.description && (
                        <p className="text-slate-300 mb-3 text-sm">{keyword.description}</p>
                      )}
                      
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <span className="text-slate-400">Match Count</span>
                          <div className="text-white font-semibold">{keyword.matchCount}</div>
                        </div>
                        <div>
                          <span className="text-slate-400">Auto Alert</span>
                          <div className={`font-semibold ${keyword.autoCreateAlert ? 'text-green-400' : 'text-slate-400'}`}>
                            {keyword.autoCreateAlert ? 'Yes' : 'No'}
                          </div>
                        </div>
                        <div>
                          <span className="text-slate-400">Status</span>
                          <div className={`font-semibold ${keyword.isActive ? 'text-green-400' : 'text-slate-400'}`}>
                            {keyword.isActive ? 'Active' : 'Inactive'}
                          </div>
                        </div>
                        <div>
                          <span className="text-slate-400">Last Matched</span>
                          <div className="text-white font-semibold">
                            {keyword.lastMatchedAt ? new Date(keyword.lastMatchedAt).toLocaleDateString() : 'Never'}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setSelectedKeyword(keyword)}
                      className="p-2 text-slate-400 hover:text-blue-400 hover:bg-blue-500/10 rounded-xl transition-all duration-200"
                      title="Edit Keyword"
                    >
                      <Edit2 className="w-5 h-5" />
                    </button>
                    <button
                      className={`p-2 rounded-xl transition-all duration-200 ${
                        keyword.isActive
                          ? 'text-slate-400 hover:text-red-400 hover:bg-red-500/10'
                          : 'text-slate-400 hover:text-green-400 hover:bg-green-500/10'
                      }`}
                      title={keyword.isActive ? 'Deactivate' : 'Activate'}
                    >
                      <Power className="w-5 h-5" />
                    </button>
                    <button
                      className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-all duration-200"
                      title="Delete Keyword"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Add Keyword Modal */}
      {showAddKeyword && (
        <AddKeywordModal
          onClose={() => setShowAddKeyword(false)}
          onAdd={handleAddKeyword}
        />
      )}
    </div>
  );
};

function AddKeywordModal({
  onClose,
  onAdd,
}: {
  onClose: () => void;
  onAdd: (keyword: string, category: SecurityKeyword['category'], severity: SecurityKeyword['severity']) => void;
}) {
  const [keyword, setKeyword] = useState('');
  const [category, setCategory] = useState<SecurityKeyword['category']>('custom');
  const [severity, setSeverity] = useState<SecurityKeyword['severity']>('medium');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!keyword.trim()) return;
    onAdd(keyword.trim(), category, severity);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <form
        onSubmit={handleSubmit}
        className="bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl w-full max-w-md p-6"
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-white">Add Keyword</h2>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">Keyword</label>
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Enter keyword or phrase..."
              autoFocus
              className="w-full px-4 py-2.5 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as SecurityKeyword['category'])}
              className="w-full px-4 py-2.5 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="threat_indicator">Threat Indicator</option>
              <option value="sensitive_data">Sensitive Data</option>
              <option value="compliance_violation">Compliance Violation</option>
              <option value="behavioral_pattern">Behavioral Pattern</option>
              <option value="system_command">System Command</option>
              <option value="custom">Custom</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">Severity</label>
            <select
              value={severity}
              onChange={(e) => setSeverity(e.target.value as SecurityKeyword['severity'])}
              className="w-full px-4 py-2.5 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-6">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 text-slate-300 hover:text-white bg-slate-700/50 hover:bg-slate-700 rounded-xl transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!keyword.trim()}
            className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white rounded-xl font-medium transition-all disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Add Keyword
          </button>
        </div>
      </form>
    </div>
  );
}

export default KeywordManager;