import React, { useState, useMemo } from 'react';
import {
  Hash,
  Plus,
  Search,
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

type Category =
  | 'threat_indicator'
  | 'sensitive_data'
  | 'compliance_violation'
  | 'behavioral_pattern'
  | 'system_command'
  | 'custom';

type Severity = 'low' | 'medium' | 'high' | 'critical';

interface SecurityKeyword {
  keywordId: string;
  keyword: string;
  description: string;
  category: Category;
  severity: Severity;
  isActive: boolean;
  isRegex: boolean;
  caseSensitive: boolean;
  wholeWordOnly: boolean;
  autoCreateAlert: boolean;
  matchCount: number;
  lastMatchedAt: string;
  createdAt: string;
  updatedAt: string;
}

interface KeywordFormState {
  keyword: string;
  description: string;
  category: Category;
  severity: Severity;
  isRegex: boolean;
  caseSensitive: boolean;
  wholeWordOnly: boolean;
  autoCreateAlert: boolean;
  isActive: boolean;
}

const INITIAL_FORM: KeywordFormState = {
  keyword: '',
  description: '',
  category: 'custom',
  severity: 'medium',
  isRegex: false,
  caseSensitive: false,
  wholeWordOnly: false,
  autoCreateAlert: false,
  isActive: true
};

const MOCK_KEYWORDS: SecurityKeyword[] = [
  {
    keywordId: 'kw-001',
    keyword: 'password',
    description: 'Generic credential mentions in plain text.',
    category: 'sensitive_data',
    severity: 'high',
    isActive: true,
    isRegex: false,
    caseSensitive: false,
    wholeWordOnly: true,
    autoCreateAlert: true,
    matchCount: 142,
    lastMatchedAt: '2026-04-18T09:12:00Z',
    createdAt: '2025-11-02T09:00:00Z',
    updatedAt: '2026-04-18T09:12:00Z'
  },
  {
    keywordId: 'kw-002',
    keyword: 'rm\\s+-rf\\s+/',
    description: 'Destructive shell command targeting root.',
    category: 'system_command',
    severity: 'critical',
    isActive: true,
    isRegex: true,
    caseSensitive: true,
    wholeWordOnly: false,
    autoCreateAlert: true,
    matchCount: 3,
    lastMatchedAt: '2026-03-22T14:05:00Z',
    createdAt: '2025-09-10T09:00:00Z',
    updatedAt: '2026-03-22T14:05:00Z'
  },
  {
    keywordId: 'kw-003',
    keyword: 'confidential',
    description: 'Document classification marker.',
    category: 'compliance_violation',
    severity: 'medium',
    isActive: true,
    isRegex: false,
    caseSensitive: false,
    wholeWordOnly: true,
    autoCreateAlert: false,
    matchCount: 67,
    lastMatchedAt: '2026-04-17T16:40:00Z',
    createdAt: '2026-01-15T09:00:00Z',
    updatedAt: '2026-04-17T16:40:00Z'
  },
  {
    keywordId: 'kw-004',
    keyword: 'ransomware',
    description: 'Threat actor vocabulary.',
    category: 'threat_indicator',
    severity: 'critical',
    isActive: true,
    isRegex: false,
    caseSensitive: false,
    wholeWordOnly: false,
    autoCreateAlert: true,
    matchCount: 8,
    lastMatchedAt: '2026-04-10T11:00:00Z',
    createdAt: '2025-10-01T09:00:00Z',
    updatedAt: '2026-04-10T11:00:00Z'
  },
  {
    keywordId: 'kw-005',
    keyword: 'after hours access',
    description: 'Off-hours activity pattern.',
    category: 'behavioral_pattern',
    severity: 'low',
    isActive: false,
    isRegex: false,
    caseSensitive: false,
    wholeWordOnly: false,
    autoCreateAlert: false,
    matchCount: 0,
    lastMatchedAt: '',
    createdAt: '2026-02-20T09:00:00Z',
    updatedAt: '2026-04-01T09:00:00Z'
  }
];

const CATEGORY_LABELS: Record<Category, string> = {
  threat_indicator: 'Threat Indicator',
  sensitive_data: 'Sensitive Data',
  compliance_violation: 'Compliance Violation',
  behavioral_pattern: 'Behavioral Pattern',
  system_command: 'System Command',
  custom: 'Custom'
};

const KeywordManager: React.FC = () => {
  const [keywords, setKeywords] = useState<SecurityKeyword[]>(MOCK_KEYWORDS);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<KeywordFormState>(INITIAL_FORM);
  const [formError, setFormError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<SecurityKeyword | null>(null);
  const [toast, setToast] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const flash = (kind: 'success' | 'error', text: string) => {
    setToast({ kind, text });
    window.setTimeout(() => setToast(null), 2500);
  };

  const filteredKeywords = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return keywords.filter((kw) => {
      const matchesSearch =
        q === '' ||
        kw.keyword.toLowerCase().includes(q) ||
        kw.description.toLowerCase().includes(q) ||
        CATEGORY_LABELS[kw.category].toLowerCase().includes(q);

      const matchesCategory = categoryFilter === 'all' || kw.category === categoryFilter;
      const matchesPriority = priorityFilter === 'all' || kw.severity === priorityFilter;
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && kw.isActive) ||
        (statusFilter === 'inactive' && !kw.isActive);

      return matchesSearch && matchesCategory && matchesPriority && matchesStatus;
    });
  }, [keywords, searchTerm, categoryFilter, priorityFilter, statusFilter]);

  const keywordStats = useMemo(
    () => ({
      total: keywords.length,
      active: keywords.filter((k) => k.isActive).length,
      critical: keywords.filter((k) => k.severity === 'critical').length,
      regex: keywords.filter((k) => k.isRegex).length
    }),
    [keywords]
  );

  const activePct = keywordStats.total > 0 ? Math.round((keywordStats.active / keywordStats.total) * 100) : 0;

  const getPriorityColor = (severity: string) => {
    switch (severity) {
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

  const resetForm = () => {
    setForm(INITIAL_FORM);
    setFormError('');
    setEditingId(null);
  };

  const openCreateModal = () => {
    resetForm();
    setModalMode('create');
    setModalOpen(true);
  };

  const openEditModal = (kw: SecurityKeyword) => {
    setEditingId(kw.keywordId);
    setForm({
      keyword: kw.keyword,
      description: kw.description,
      category: kw.category,
      severity: kw.severity,
      isRegex: kw.isRegex,
      caseSensitive: kw.caseSensitive,
      wholeWordOnly: kw.wholeWordOnly,
      autoCreateAlert: kw.autoCreateAlert,
      isActive: kw.isActive
    });
    setFormError('');
    setModalMode('edit');
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    resetForm();
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = form.keyword.trim();
    if (!trimmed) {
      setFormError('Keyword is required.');
      return;
    }

    if (form.isRegex) {
      try {
        new RegExp(trimmed);
      } catch {
        setFormError('Invalid regular expression.');
        return;
      }
    }

    const duplicate = keywords.some(
      (k) =>
        k.keyword.toLowerCase() === trimmed.toLowerCase() &&
        (modalMode === 'create' || k.keywordId !== editingId)
    );
    if (duplicate) {
      setFormError('A keyword with this value already exists.');
      return;
    }

    const now = new Date().toISOString();

    if (modalMode === 'create') {
      const newKeyword: SecurityKeyword = {
        keywordId: `kw-${Date.now().toString(36)}`,
        keyword: trimmed,
        description: form.description.trim(),
        category: form.category,
        severity: form.severity,
        isActive: form.isActive,
        isRegex: form.isRegex,
        caseSensitive: form.caseSensitive,
        wholeWordOnly: form.wholeWordOnly,
        autoCreateAlert: form.autoCreateAlert,
        matchCount: 0,
        lastMatchedAt: '',
        createdAt: now,
        updatedAt: now
      };
      setKeywords((prev) => [newKeyword, ...prev]);
      flash('success', `Added keyword "${trimmed}"`);
    } else if (editingId) {
      setKeywords((prev) =>
        prev.map((k) =>
          k.keywordId === editingId
            ? {
                ...k,
                keyword: trimmed,
                description: form.description.trim(),
                category: form.category,
                severity: form.severity,
                isActive: form.isActive,
                isRegex: form.isRegex,
                caseSensitive: form.caseSensitive,
                wholeWordOnly: form.wholeWordOnly,
                autoCreateAlert: form.autoCreateAlert,
                updatedAt: now
              }
            : k
        )
      );
      flash('success', 'Keyword updated');
    }

    closeModal();
  };

  const handleToggleActive = (kw: SecurityKeyword) => {
    const now = new Date().toISOString();
    setKeywords((prev) =>
      prev.map((k) =>
        k.keywordId === kw.keywordId ? { ...k, isActive: !k.isActive, updatedAt: now } : k
      )
    );
    flash('success', `${kw.keyword} ${kw.isActive ? 'deactivated' : 'activated'}`);
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    const name = deleteTarget.keyword;
    setKeywords((prev) => prev.filter((k) => k.keywordId !== deleteTarget.keywordId));
    setDeleteTarget(null);
    flash('success', `Deleted "${name}"`);
  };

  const handleExportCSV = () => {
    if (filteredKeywords.length === 0) {
      flash('error', 'No keywords to export');
      return;
    }
    const headers = [
      'keywordId',
      'keyword',
      'description',
      'category',
      'severity',
      'isActive',
      'isRegex',
      'caseSensitive',
      'wholeWordOnly',
      'autoCreateAlert',
      'matchCount',
      'lastMatchedAt',
      'createdAt',
      'updatedAt'
    ];
    const escape = (v: unknown) => {
      const s = v == null ? '' : String(v);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const rows = filteredKeywords.map((k) =>
      [
        k.keywordId,
        k.keyword,
        k.description,
        k.category,
        k.severity,
        k.isActive,
        k.isRegex,
        k.caseSensitive,
        k.wholeWordOnly,
        k.autoCreateAlert,
        k.matchCount,
        k.lastMatchedAt,
        k.createdAt,
        k.updatedAt
      ]
        .map(escape)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `keywords_export_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    URL.revokeObjectURL(url);
    document.body.removeChild(link);
    flash('success', `Exported ${filteredKeywords.length} keyword(s)`);
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setCategoryFilter('all');
    setPriorityFilter('all');
    setStatusFilter('all');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      {/* Toast */}
      {toast && (
        <div
          className={`fixed top-6 right-6 z-[60] px-5 py-3 rounded-xl shadow-2xl border text-sm font-medium ${
            toast.kind === 'success'
              ? 'bg-green-500/20 border-green-500/40 text-green-200'
              : 'bg-red-500/20 border-red-500/40 text-red-200'
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* Page Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-white via-blue-200 to-cyan-300 bg-clip-text text-transparent mb-2">
              Keyword Management
            </h1>
            <p className="text-slate-400 text-lg">
              Monitor and manage security keywords for enhanced threat detection
            </p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <button
              onClick={openCreateModal}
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
              Export CSV
            </button>
            <button
              onClick={handleResetFilters}
              className="flex items-center gap-2 px-4 py-3 bg-slate-800/50 hover:bg-slate-700/50 text-slate-300 hover:text-white rounded-xl transition-all duration-200 border border-slate-600/30"
            >
              Reset Filters
            </button>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center">
              <Hash className="w-6 h-6 text-white" />
            </div>
          </div>
          <h3 className="text-3xl font-bold text-white mb-1">{keywordStats.total}</h3>
          <p className="text-slate-400 font-medium">Total Keywords</p>
          <p className="text-xs text-slate-500 mt-1">All configured keywords</p>
        </div>

        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-xl flex items-center justify-center">
              <Activity className="w-6 h-6 text-white" />
            </div>
            <div className="text-green-400 text-sm font-medium">{activePct}% active</div>
          </div>
          <h3 className="text-3xl font-bold text-white mb-1">{keywordStats.active}</h3>
          <p className="text-slate-400 font-medium">Active Keywords</p>
          <p className="text-xs text-slate-500 mt-1">Currently monitoring</p>
        </div>

        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-red-600 rounded-xl flex items-center justify-center">
              <AlertTriangle className="w-6 h-6 text-white" />
            </div>
          </div>
          <h3 className="text-3xl font-bold text-white mb-1">{keywordStats.critical}</h3>
          <p className="text-slate-400 font-medium">Critical Keywords</p>
          <p className="text-xs text-slate-500 mt-1">High priority alerts</p>
        </div>

        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl flex items-center justify-center">
              <Eye className="w-6 h-6 text-white" />
            </div>
          </div>
          <h3 className="text-3xl font-bold text-white mb-1">{keywordStats.regex}</h3>
          <p className="text-slate-400 font-medium">Regex Patterns</p>
          <p className="text-xs text-slate-500 mt-1">Advanced matching</p>
        </div>
      </div>

      {/* Main Content */}
      <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
        {/* Filters */}
        <div className="flex flex-col lg:flex-row gap-4 mb-6">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search keywords by name, description, or category..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-12 pr-4 py-3 w-full bg-slate-700/50 border border-slate-600/50 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          <div className="flex gap-4 flex-wrap">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-4 py-3 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500 min-w-[180px]"
            >
              <option value="all">All Categories</option>
              {(Object.keys(CATEGORY_LABELS) as Category[]).map((c) => (
                <option key={c} value={c}>
                  {CATEGORY_LABELS[c]}
                </option>
              ))}
            </select>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="px-4 py-3 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500 min-w-[140px]"
            >
              <option value="all">All Severities</option>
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

        {/* Keywords List */}
        <div className="grid gap-4">
          {filteredKeywords.length === 0 ? (
            <div className="text-center py-12">
              <Hash className="w-16 h-16 text-slate-600 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-slate-300 mb-2">No keywords found</h3>
              <p className="text-slate-500">
                {keywords.length === 0
                  ? 'No keywords yet. Click "Add Keyword" to create one.'
                  : 'Try adjusting your search filters.'}
              </p>
            </div>
          ) : (
            filteredKeywords.map((kw) => (
              <div
                key={kw.keywordId}
                className="bg-slate-700/30 border border-slate-600/30 rounded-xl p-6 hover:bg-slate-700/50 transition-all duration-200"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-4 flex-1 min-w-0">
                    <div
                      className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${
                        kw.isActive
                          ? 'bg-green-500/20 border border-green-500/30'
                          : 'bg-slate-600/30 border border-slate-500/30'
                      }`}
                    >
                      {kw.isRegex ? (
                        <Radio className="w-6 h-6 text-purple-400" />
                      ) : (
                        <Hash className={`w-6 h-6 ${kw.isActive ? 'text-green-400' : 'text-slate-400'}`} />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-2 flex-wrap">
                        <h3 className="text-xl font-bold text-white font-mono truncate">{kw.keyword}</h3>
                        <span
                          className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${getPriorityColor(
                            kw.severity
                          )}`}
                        >
                          {kw.severity.toUpperCase()}
                        </span>
                        <span className="px-3 py-1 bg-slate-600/50 text-slate-300 rounded-full text-sm font-medium">
                          {CATEGORY_LABELS[kw.category]}
                        </span>
                        {kw.isRegex && (
                          <span className="px-3 py-1 bg-purple-500/20 text-purple-400 border border-purple-500/30 rounded-full text-sm font-medium">
                            REGEX
                          </span>
                        )}
                      </div>

                      {kw.description && <p className="text-slate-300 mb-3 text-sm">{kw.description}</p>}

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <span className="text-slate-400">Match Count</span>
                          <div className="text-white font-semibold">{kw.matchCount}</div>
                        </div>
                        <div>
                          <span className="text-slate-400">Auto Alert</span>
                          <div
                            className={`font-semibold ${kw.autoCreateAlert ? 'text-green-400' : 'text-slate-400'}`}
                          >
                            {kw.autoCreateAlert ? 'Yes' : 'No'}
                          </div>
                        </div>
                        <div>
                          <span className="text-slate-400">Status</span>
                          <div className={`font-semibold ${kw.isActive ? 'text-green-400' : 'text-slate-400'}`}>
                            {kw.isActive ? 'Active' : 'Inactive'}
                          </div>
                        </div>
                        <div>
                          <span className="text-slate-400">Last Matched</span>
                          <div className="text-white font-semibold">
                            {kw.lastMatchedAt ? new Date(kw.lastMatchedAt).toLocaleDateString() : 'Never'}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      onClick={() => openEditModal(kw)}
                      className="p-2 text-slate-400 hover:text-blue-400 hover:bg-blue-500/10 rounded-xl transition-all duration-200"
                      title="Edit Keyword"
                    >
                      <Edit2 className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => handleToggleActive(kw)}
                      className={`p-2 rounded-xl transition-all duration-200 ${
                        kw.isActive
                          ? 'text-green-400 hover:text-red-400 hover:bg-red-500/10 bg-green-500/10'
                          : 'text-slate-400 hover:text-green-400 hover:bg-green-500/10'
                      }`}
                      title={kw.isActive ? 'Deactivate' : 'Activate'}
                    >
                      <Power className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => setDeleteTarget(kw)}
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

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={closeModal}
        >
          <form
            onSubmit={handleFormSubmit}
            onClick={(e) => e.stopPropagation()}
            className="bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between p-6 border-b border-slate-700">
              <h2 className="text-xl font-bold text-white">
                {modalMode === 'create' ? 'Add Keyword' : 'Edit Keyword'}
              </h2>
              <button type="button" onClick={closeModal} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {formError && (
                <div className="bg-red-500/10 border border-red-500/30 text-red-300 rounded-lg p-3 text-sm">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Keyword *</label>
                <input
                  type="text"
                  value={form.keyword}
                  onChange={(e) => setForm({ ...form, keyword: e.target.value })}
                  placeholder={form.isRegex ? 'e.g. rm\\s+-rf\\s+/' : 'Enter keyword or phrase'}
                  autoFocus
                  className="w-full px-4 py-2.5 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Description</label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  rows={2}
                  placeholder="Optional context for reviewers"
                  className="w-full px-4 py-2.5 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Category</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value as Category })}
                    className="w-full px-4 py-2.5 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {(Object.keys(CATEGORY_LABELS) as Category[]).map((c) => (
                      <option key={c} value={c}>
                        {CATEGORY_LABELS[c]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Severity</label>
                  <select
                    value={form.severity}
                    onChange={(e) => setForm({ ...form, severity: e.target.value as Severity })}
                    className="w-full px-4 py-2.5 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="critical">Critical</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                    className="w-4 h-4 accent-blue-500"
                  />
                  Active
                </label>
                <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isRegex}
                    onChange={(e) => setForm({ ...form, isRegex: e.target.checked })}
                    className="w-4 h-4 accent-purple-500"
                  />
                  Regex pattern
                </label>
                <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.caseSensitive}
                    onChange={(e) => setForm({ ...form, caseSensitive: e.target.checked })}
                    className="w-4 h-4 accent-blue-500"
                  />
                  Case sensitive
                </label>
                <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.wholeWordOnly}
                    onChange={(e) => setForm({ ...form, wholeWordOnly: e.target.checked })}
                    className="w-4 h-4 accent-blue-500"
                  />
                  Whole word only
                </label>
                <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer col-span-2">
                  <input
                    type="checkbox"
                    checked={form.autoCreateAlert}
                    onChange={(e) => setForm({ ...form, autoCreateAlert: e.target.checked })}
                    className="w-4 h-4 accent-red-500"
                  />
                  Auto-create alert on match
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-3 p-6 border-t border-slate-700">
              <button
                type="button"
                onClick={closeModal}
                className="px-4 py-2.5 text-slate-300 hover:text-white bg-slate-700/50 hover:bg-slate-700 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white rounded-xl font-medium transition-all"
              >
                {modalMode === 'create' ? 'Add Keyword' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl w-full max-w-md p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-center w-12 h-12 bg-red-500/20 rounded-full mx-auto mb-4">
              <AlertTriangle className="w-6 h-6 text-red-400" />
            </div>
            <h3 className="text-xl font-bold text-white text-center mb-2">Delete Keyword</h3>
            <p className="text-slate-400 text-center mb-6">
              Delete <span className="text-white font-mono font-semibold">{deleteTarget.keyword}</span>? This cannot be
              undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteTarget(null)}
                className="flex-1 px-4 py-3 bg-slate-700/50 hover:bg-slate-600/50 text-slate-300 hover:text-white rounded-xl font-medium transition-all border border-slate-600/30"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                className="flex-1 px-4 py-3 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white rounded-xl font-medium transition-all shadow-lg shadow-red-500/25"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default KeywordManager;
