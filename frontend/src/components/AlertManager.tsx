import React, { useState, useMemo } from 'react';
import {
  AlertTriangle,
  CheckCircle,
  XCircle,
  Search,
  MoreHorizontal,
  Edit3,
  AlertCircle,
  RefreshCw,
  Zap,
  Clock,
  Download,
  Plus,
  Trash2,
  X
} from 'lucide-react';

type AlertType =
  | 'keyword_detection'
  | 'suspicious_behavior'
  | 'unauthorized_access'
  | 'data_breach'
  | 'system_anomaly'
  | 'manual_report'
  | 'threat_intelligence';

type Severity = 'low' | 'medium' | 'high' | 'critical';
type Priority = 'P1' | 'P2' | 'P3' | 'P4';
type Status = 'open' | 'acknowledged' | 'in_progress' | 'resolved' | 'closed' | 'false_positive';

interface SecurityAlert {
  alertId: string;
  title: string;
  description: string;
  alertType: AlertType;
  severity: Severity;
  priority: Priority;
  status: Status;
  sourceSystem?: string;
  sourceReference?: string;
  triggeredKeywords?: string[];
  assignedTo?: { userId: string; username: string; email: string };
  acknowledgedAt?: string;
  resolvedAt?: string;
  resolutionNotes?: string;
  createdAt: string;
  updatedAt: string;
}

interface AlertFormState {
  title: string;
  description: string;
  alertType: AlertType;
  severity: Severity;
  priority: Priority;
  status: Status;
  sourceSystem: string;
  sourceReference: string;
  triggeredKeywords: string;
}

const INITIAL_FORM: AlertFormState = {
  title: '',
  description: '',
  alertType: 'keyword_detection',
  severity: 'medium',
  priority: 'P3',
  status: 'open',
  sourceSystem: '',
  sourceReference: '',
  triggeredKeywords: ''
};

const MOCK_ALERTS: SecurityAlert[] = [
  {
    alertId: 'alrt-001',
    title: 'Suspicious Login from Unrecognized IP',
    description: 'Multiple failed login attempts detected from IP 203.0.113.42 targeting admin account.',
    alertType: 'unauthorized_access',
    severity: 'critical',
    priority: 'P1',
    status: 'open',
    sourceSystem: 'AuthGateway',
    sourceReference: 'AUTH-2026-0418-001',
    triggeredKeywords: ['brute-force', 'admin'],
    assignedTo: { userId: 'u1', username: 'sarah.k', email: 'sarah@hawkear.com' },
    createdAt: '2026-04-18T09:12:00Z',
    updatedAt: '2026-04-18T09:12:00Z'
  },
  {
    alertId: 'alrt-002',
    title: 'Keyword Match: "confidential"',
    description: 'Outbound email flagged for containing sensitive keyword in attachment filename.',
    alertType: 'keyword_detection',
    severity: 'high',
    priority: 'P2',
    status: 'acknowledged',
    sourceSystem: 'EmailMonitor',
    sourceReference: 'EM-88421',
    triggeredKeywords: ['confidential', 'leak'],
    acknowledgedAt: '2026-04-18T10:05:00Z',
    createdAt: '2026-04-18T08:30:00Z',
    updatedAt: '2026-04-18T10:05:00Z'
  },
  {
    alertId: 'alrt-003',
    title: 'Unusual Data Transfer Volume',
    description: 'Workstation WS-142 transferred 4.2GB to external storage in a 10-minute window.',
    alertType: 'system_anomaly',
    severity: 'medium',
    priority: 'P3',
    status: 'in_progress',
    sourceSystem: 'DLP-Engine',
    sourceReference: 'DLP-77123',
    createdAt: '2026-04-17T22:40:00Z',
    updatedAt: '2026-04-18T07:15:00Z'
  },
  {
    alertId: 'alrt-004',
    title: 'Port Scan Detected',
    description: 'Sequential scan across ports 20-1024 observed on perimeter firewall.',
    alertType: 'suspicious_behavior',
    severity: 'low',
    priority: 'P4',
    status: 'resolved',
    sourceSystem: 'FirewallIDS',
    sourceReference: 'FW-5501',
    resolvedAt: '2026-04-18T06:00:00Z',
    resolutionNotes: 'Source IP blocked at edge.',
    createdAt: '2026-04-17T19:22:00Z',
    updatedAt: '2026-04-18T06:00:00Z'
  }
];

const AlertManager: React.FC = () => {
  const [alerts, setAlerts] = useState<SecurityAlert[]>(MOCK_ALERTS);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [severityFilter, setSeverityFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<AlertFormState>(INITIAL_FORM);
  const [formError, setFormError] = useState<string>('');

  const filteredAlerts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return alerts.filter((alert) => {
      const matchesSearch =
        q === '' ||
        alert.title.toLowerCase().includes(q) ||
        alert.description.toLowerCase().includes(q) ||
        alert.sourceSystem?.toLowerCase().includes(q) ||
        alert.sourceReference?.toLowerCase().includes(q) ||
        alert.triggeredKeywords?.some((k) => k.toLowerCase().includes(q));

      const matchesStatus = statusFilter === 'all' || alert.status === statusFilter;
      const matchesSeverity = severityFilter === 'all' || alert.severity === severityFilter;
      const matchesType = typeFilter === 'all' || alert.alertType === typeFilter;

      return matchesSearch && matchesStatus && matchesSeverity && matchesType;
    });
  }, [alerts, searchTerm, statusFilter, severityFilter, typeFilter]);

  const totalAlerts = alerts.length;
  const openAlerts = alerts.filter((a) => a.status === 'open').length;
  const criticalAlerts = alerts.filter((a) => a.severity === 'critical').length;
  const acknowledgedAlerts = alerts.filter((a) => a.status === 'acknowledged').length;

  const openCreateModal = () => {
    setModalMode('create');
    setEditingId(null);
    setFormData(INITIAL_FORM);
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (alert: SecurityAlert) => {
    setModalMode('edit');
    setEditingId(alert.alertId);
    setFormData({
      title: alert.title,
      description: alert.description,
      alertType: alert.alertType,
      severity: alert.severity,
      priority: alert.priority,
      status: alert.status,
      sourceSystem: alert.sourceSystem ?? '',
      sourceReference: alert.sourceReference ?? '',
      triggeredKeywords: (alert.triggeredKeywords ?? []).join(', ')
    });
    setFormError('');
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingId(null);
    setFormError('');
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.description.trim()) {
      setFormError('Title and description are required.');
      return;
    }

    const keywords = formData.triggeredKeywords
      .split(',')
      .map((k) => k.trim())
      .filter(Boolean);

    const now = new Date().toISOString();

    if (modalMode === 'create') {
      const newAlert: SecurityAlert = {
        alertId: `alrt-${Date.now().toString(36)}`,
        title: formData.title.trim(),
        description: formData.description.trim(),
        alertType: formData.alertType,
        severity: formData.severity,
        priority: formData.priority,
        status: formData.status,
        sourceSystem: formData.sourceSystem.trim() || undefined,
        sourceReference: formData.sourceReference.trim() || undefined,
        triggeredKeywords: keywords.length ? keywords : undefined,
        createdAt: now,
        updatedAt: now
      };
      setAlerts((prev) => [newAlert, ...prev]);
    } else if (editingId) {
      setAlerts((prev) =>
        prev.map((a) =>
          a.alertId === editingId
            ? {
                ...a,
                title: formData.title.trim(),
                description: formData.description.trim(),
                alertType: formData.alertType,
                severity: formData.severity,
                priority: formData.priority,
                status: formData.status,
                sourceSystem: formData.sourceSystem.trim() || undefined,
                sourceReference: formData.sourceReference.trim() || undefined,
                triggeredKeywords: keywords.length ? keywords : undefined,
                updatedAt: now
              }
            : a
        )
      );
    }

    closeModal();
  };

  const handleDeleteAlert = (alertId: string) => {
    const target = alerts.find((a) => a.alertId === alertId);
    const label = target ? `"${target.title}"` : 'this alert';
    if (!window.confirm(`Delete ${label}? This cannot be undone.`)) return;
    setAlerts((prev) => prev.filter((a) => a.alertId !== alertId));
  };

  const handleAcknowledgeAlert = (alertId: string) => {
    const now = new Date().toISOString();
    setAlerts((prev) =>
      prev.map((a) =>
        a.alertId === alertId && a.status === 'open'
          ? { ...a, status: 'acknowledged', acknowledgedAt: now, updatedAt: now }
          : a
      )
    );
  };

  const handleResolveAlert = (alertId: string) => {
    const notes = window.prompt('Resolution notes (optional):', '') ?? '';
    const now = new Date().toISOString();
    setAlerts((prev) =>
      prev.map((a) =>
        a.alertId === alertId
          ? {
              ...a,
              status: 'resolved',
              resolvedAt: now,
              resolutionNotes: notes.trim() || 'Resolved from alert manager',
              updatedAt: now
            }
          : a
      )
    );
  };

  const handleViewAlert = (alert: SecurityAlert) => {
    window.alert(
      `Alert Details\n\n` +
        `Title: ${alert.title}\n` +
        `Severity: ${alert.severity}\n` +
        `Status: ${alert.status}\n` +
        `Priority: ${alert.priority}\n` +
        `Source: ${alert.sourceSystem ?? 'Unknown'}\n` +
        `Reference: ${alert.sourceReference ?? 'N/A'}\n\n` +
        `Description:\n${alert.description}`
    );
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setStatusFilter('all');
    setSeverityFilter('all');
    setTypeFilter('all');
  };

  const handleExportAlerts = () => {
    if (filteredAlerts.length === 0) {
      window.alert('No alerts to export.');
      return;
    }
    const headers = [
      'alertId',
      'title',
      'description',
      'alertType',
      'severity',
      'priority',
      'status',
      'sourceSystem',
      'sourceReference',
      'triggeredKeywords',
      'createdAt',
      'updatedAt'
    ];
    const escape = (v: unknown) => {
      const s = v == null ? '' : String(v);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const rows = filteredAlerts.map((a) =>
      [
        a.alertId,
        a.title,
        a.description,
        a.alertType,
        a.severity,
        a.priority,
        a.status,
        a.sourceSystem ?? '',
        a.sourceReference ?? '',
        (a.triggeredKeywords ?? []).join('|'),
        a.createdAt,
        a.updatedAt
      ]
        .map(escape)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `security_alerts_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(link);
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'bg-gradient-to-r from-red-600 to-rose-600';
      case 'high':
        return 'bg-gradient-to-r from-orange-500 to-red-500';
      case 'medium':
        return 'bg-gradient-to-r from-yellow-500 to-orange-500';
      case 'low':
        return 'bg-gradient-to-r from-blue-500 to-cyan-500';
      default:
        return 'bg-gradient-to-r from-slate-500 to-slate-600';
    }
  };

  const getSeverityBadgeColor = (severity: string) => {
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

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'open':
        return 'bg-red-500/20 text-red-400';
      case 'acknowledged':
        return 'bg-yellow-500/20 text-yellow-400';
      case 'in_progress':
        return 'bg-blue-500/20 text-blue-400';
      case 'resolved':
        return 'bg-green-500/20 text-green-400';
      case 'closed':
        return 'bg-slate-500/20 text-slate-400';
      default:
        return 'bg-slate-500/20 text-slate-400';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      {/* Page Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-white via-red-200 to-orange-300 bg-clip-text text-transparent mb-2">
              Alert Management
            </h1>
            <p className="text-slate-400 text-lg">Security Operations Center - Real-time Alert Monitoring</p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <button
              onClick={openCreateModal}
              className="flex items-center gap-2 px-4 py-3 bg-red-500/10 hover:bg-red-500/20 text-red-400 hover:text-red-300 rounded-xl transition-all duration-200 border border-red-500/30"
            >
              <Plus className="w-5 h-5" />
              Create Alert
            </button>
            <button
              onClick={handleExportAlerts}
              className="flex items-center gap-2 px-4 py-3 bg-green-500/10 hover:bg-green-500/20 text-green-400 hover:text-green-300 rounded-xl transition-all duration-200 border border-green-500/30"
            >
              <Download className="w-5 h-5" />
              Export CSV
            </button>
            <button
              onClick={handleResetFilters}
              className="flex items-center gap-2 px-4 py-3 bg-slate-800/50 hover:bg-slate-700/50 text-slate-300 hover:text-white rounded-xl transition-all duration-200 border border-slate-600/30"
            >
              <RefreshCw className="w-5 h-5" />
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
              <AlertTriangle className="w-6 h-6 text-white" />
            </div>
            <div className="text-blue-400 text-sm font-medium">All time</div>
          </div>
          <div>
            <h3 className="text-3xl font-bold text-white mb-1">{totalAlerts}</h3>
            <p className="text-slate-400 font-medium">Total Alerts</p>
            <p className="text-xs text-slate-500 mt-1">All alert types</p>
          </div>
        </div>

        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-red-600 rounded-xl flex items-center justify-center">
              <AlertCircle className="w-6 h-6 text-white" />
            </div>
            <div className="text-red-400 text-sm font-medium">Needs attention</div>
          </div>
          <div>
            <h3 className="text-3xl font-bold text-white mb-1">{openAlerts}</h3>
            <p className="text-slate-400 font-medium">Open Alerts</p>
            <p className="text-xs text-slate-500 mt-1">Requiring action</p>
          </div>
        </div>

        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl flex items-center justify-center">
              <Zap className="w-6 h-6 text-white" />
            </div>
          </div>
          <div>
            <h3 className="text-3xl font-bold text-white mb-1">{criticalAlerts}</h3>
            <p className="text-slate-400 font-medium">Critical Alerts</p>
            <p className="text-xs text-slate-500 mt-1">High priority</p>
          </div>
        </div>

        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-xl flex items-center justify-center">
              <Clock className="w-6 h-6 text-white" />
            </div>
          </div>
          <div>
            <h3 className="text-3xl font-bold text-white mb-1">{acknowledgedAlerts}</h3>
            <p className="text-slate-400 font-medium">Acknowledged</p>
            <p className="text-xs text-slate-500 mt-1">Under review</p>
          </div>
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
                placeholder="Search alerts by title, description, source, or keyword..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-12 pr-4 py-3 w-full bg-slate-700/50 border border-slate-600/50 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
              />
            </div>
          </div>

          <div className="flex gap-4 flex-wrap">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-3 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-red-500 min-w-[140px]"
            >
              <option value="all">All Status</option>
              <option value="open">Open</option>
              <option value="acknowledged">Acknowledged</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
              <option value="false_positive">False Positive</option>
            </select>

            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="px-4 py-3 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-red-500 min-w-[120px]"
            >
              <option value="all">All Severities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-4 py-3 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-red-500 min-w-[180px]"
            >
              <option value="all">All Types</option>
              <option value="keyword_detection">Keyword Detection</option>
              <option value="suspicious_behavior">Suspicious Behavior</option>
              <option value="unauthorized_access">Unauthorized Access</option>
              <option value="data_breach">Data Breach</option>
              <option value="system_anomaly">System Anomaly</option>
              <option value="manual_report">Manual Report</option>
              <option value="threat_intelligence">Threat Intelligence</option>
            </select>
          </div>
        </div>

        {/* Alerts List */}
        <div className="space-y-4">
          {filteredAlerts.length === 0 ? (
            <div className="text-center py-12">
              <AlertTriangle className="w-16 h-16 text-slate-600 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-slate-300 mb-2">No alerts found</h3>
              <p className="text-slate-500">
                {alerts.length === 0
                  ? 'No alerts yet. Click "Create Alert" to add one.'
                  : 'Try adjusting your search filters.'}
              </p>
            </div>
          ) : (
            filteredAlerts.map((alert) => (
              <div
                key={alert.alertId}
                className="bg-slate-700/30 border border-slate-600/30 rounded-xl p-6 hover:bg-slate-700/50 transition-all duration-200"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4 flex-1">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${getSeverityColor(alert.severity)}`}>
                      <AlertTriangle className="w-6 h-6 text-white" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-3 flex-wrap">
                        <h3 className="text-xl font-bold text-white truncate">{alert.title}</h3>
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${getSeverityBadgeColor(alert.severity)}`}>
                          {alert.severity.toUpperCase()}
                        </span>
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(alert.status)}`}>
                          {alert.status.replace('_', ' ').toUpperCase()}
                        </span>
                        <span className="px-3 py-1 bg-slate-600/50 text-slate-300 rounded-full text-sm font-medium">
                          {alert.priority}
                        </span>
                      </div>

                      <p className="text-slate-300 mb-4 leading-relaxed">{alert.description}</p>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <span className="text-slate-400">Source</span>
                          <div className="text-white font-medium">{alert.sourceSystem || 'Unknown'}</div>
                        </div>
                        <div>
                          <span className="text-slate-400">Reference</span>
                          <div className="text-white font-medium truncate" title={alert.sourceReference}>
                            {alert.sourceReference || 'N/A'}
                          </div>
                        </div>
                        <div>
                          <span className="text-slate-400">Assigned To</span>
                          <div className="text-white font-medium">{alert.assignedTo?.username || 'Unassigned'}</div>
                        </div>
                        <div>
                          <span className="text-slate-400">Created</span>
                          <div className="text-white font-medium">
                            {new Date(alert.createdAt).toLocaleDateString()}
                          </div>
                        </div>
                      </div>

                      {alert.triggeredKeywords && alert.triggeredKeywords.length > 0 && (
                        <div className="mt-4 pt-4 border-t border-slate-700/50">
                          <span className="text-slate-400 text-sm">Triggered Keywords:</span>
                          <div className="flex flex-wrap gap-2 mt-2">
                            {alert.triggeredKeywords.map((keyword, index) => (
                              <span key={index} className="px-3 py-1 bg-red-500/20 text-red-400 rounded-full text-xs font-medium">
                                {keyword}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 ml-4">
                    <button
                      onClick={() => openEditModal(alert)}
                      className="p-2 text-slate-400 hover:text-blue-400 hover:bg-blue-500/10 rounded-xl transition-all duration-200"
                      title="Edit Alert"
                    >
                      <Edit3 className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => handleAcknowledgeAlert(alert.alertId)}
                      disabled={alert.status !== 'open'}
                      className={`p-2 rounded-xl transition-all duration-200 ${
                        alert.status === 'acknowledged'
                          ? 'text-green-500 bg-green-500/20'
                          : alert.status !== 'open'
                          ? 'text-slate-600 cursor-not-allowed'
                          : 'text-slate-400 hover:text-green-400 hover:bg-green-500/10'
                      }`}
                      title={
                        alert.status === 'open'
                          ? 'Acknowledge Alert'
                          : alert.status === 'acknowledged'
                          ? 'Already Acknowledged'
                          : 'Cannot acknowledge'
                      }
                    >
                      <CheckCircle className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => handleResolveAlert(alert.alertId)}
                      disabled={alert.status === 'resolved' || alert.status === 'closed'}
                      className={`p-2 rounded-xl transition-all duration-200 ${
                        alert.status === 'resolved'
                          ? 'text-purple-500 bg-purple-500/20 cursor-not-allowed'
                          : alert.status === 'closed'
                          ? 'text-slate-600 cursor-not-allowed'
                          : 'text-slate-400 hover:text-purple-400 hover:bg-purple-500/10'
                      }`}
                      title={alert.status === 'resolved' ? 'Already Resolved' : 'Resolve Alert'}
                    >
                      <XCircle className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => handleViewAlert(alert)}
                      className="p-2 text-slate-400 hover:text-slate-300 hover:bg-slate-600/30 rounded-xl transition-all duration-200"
                      title="View Details"
                    >
                      <MoreHorizontal className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => handleDeleteAlert(alert.alertId)}
                      className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-all duration-200"
                      title="Delete Alert"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={closeModal}
        >
          <div
            className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <form onSubmit={handleFormSubmit}>
              <div className="flex items-center justify-between p-6 border-b border-slate-700">
                <h2 className="text-2xl font-bold text-white">
                  {modalMode === 'create' ? 'Create Alert' : 'Edit Alert'}
                </h2>
                <button
                  type="button"
                  onClick={closeModal}
                  className="p-2 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg transition"
                >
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
                  <label className="block text-sm font-medium text-slate-300 mb-1">Title *</label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Description *</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={3}
                    className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Alert Type</label>
                    <select
                      value={formData.alertType}
                      onChange={(e) => setFormData({ ...formData, alertType: e.target.value as AlertType })}
                      className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                    >
                      <option value="keyword_detection">Keyword Detection</option>
                      <option value="suspicious_behavior">Suspicious Behavior</option>
                      <option value="unauthorized_access">Unauthorized Access</option>
                      <option value="data_breach">Data Breach</option>
                      <option value="system_anomaly">System Anomaly</option>
                      <option value="manual_report">Manual Report</option>
                      <option value="threat_intelligence">Threat Intelligence</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Severity</label>
                    <select
                      value={formData.severity}
                      onChange={(e) => setFormData({ ...formData, severity: e.target.value as Severity })}
                      className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                      <option value="critical">Critical</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Priority</label>
                    <select
                      value={formData.priority}
                      onChange={(e) => setFormData({ ...formData, priority: e.target.value as Priority })}
                      className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                    >
                      <option value="P1">P1</option>
                      <option value="P2">P2</option>
                      <option value="P3">P3</option>
                      <option value="P4">P4</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Status</label>
                    <select
                      value={formData.status}
                      onChange={(e) => setFormData({ ...formData, status: e.target.value as Status })}
                      className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                    >
                      <option value="open">Open</option>
                      <option value="acknowledged">Acknowledged</option>
                      <option value="in_progress">In Progress</option>
                      <option value="resolved">Resolved</option>
                      <option value="closed">Closed</option>
                      <option value="false_positive">False Positive</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Source System</label>
                    <input
                      type="text"
                      value={formData.sourceSystem}
                      onChange={(e) => setFormData({ ...formData, sourceSystem: e.target.value })}
                      className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1">Source Reference</label>
                    <input
                      type="text"
                      value={formData.sourceReference}
                      onChange={(e) => setFormData({ ...formData, sourceReference: e.target.value })}
                      className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">
                    Triggered Keywords (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={formData.triggeredKeywords}
                    onChange={(e) => setFormData({ ...formData, triggeredKeywords: e.target.value })}
                    placeholder="e.g. confidential, leak, breach"
                    className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 p-6 border-t border-slate-700">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2 text-slate-300 hover:text-white hover:bg-slate-700 rounded-lg transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition font-medium"
                >
                  {modalMode === 'create' ? 'Create Alert' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AlertManager;
