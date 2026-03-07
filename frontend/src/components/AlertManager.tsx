import React, { useState, useEffect } from 'react';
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
  Download
} from 'lucide-react';
import { API_CONFIG, createApiUrl } from '../config/api';

interface SecurityAlert {
  alertId: string;
  title: string;
  description: string;
  alertType: 'keyword_detection' | 'suspicious_behavior' | 'unauthorized_access' | 'data_breach' | 'system_anomaly' | 'manual_report' | 'threat_intelligence';
  severity: 'low' | 'medium' | 'high' | 'critical';
  priority: 'P1' | 'P2' | 'P3' | 'P4';
  status: 'open' | 'acknowledged' | 'in_progress' | 'resolved' | 'closed' | 'false_positive';
  sourceSystem?: string;
  sourceReference?: string;
  rawData?: any;
  metadata?: any;
  triggeredKeywords?: string[];
  createdById?: string;
  createdBy?: {
    userId: string;
    username: string;
    email: string;
  };
  assignedToId?: string;
  assignedTo?: {
    userId: string;
    username: string;
    email: string;
  };
  assignedAt?: string;
  acknowledgedAt?: string;
  acknowledgedById?: string;
  acknowledgedBy?: {
    userId: string;
    username: string;
    email: string;
  };
  resolvedAt?: string;
  resolvedById?: string;
  resolvedBy?: {
    userId: string;
    username: string;
    email: string;
  };
  resolutionNotes?: string;
  resolutionCategory?: string;
  createdAt: string;
  updatedAt: string;
  slaBreached?: boolean;
  escalated?: boolean;
  escalatedAt?: string;
  lastModifiedAt?: string;
  lastModifiedById?: string;
  confirmed?: boolean;
  confirmedAt?: string;
  confirmedById?: string;
}

interface AlertManagerProps {
  // Remove onNavigate prop as we're using Layout component now
}

const AlertManager: React.FC<AlertManagerProps> = () => {
  const [alerts, setAlerts] = useState<SecurityAlert[]>([]);
  const [filteredAlerts, setFilteredAlerts] = useState<SecurityAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');

  // Helper function to derive status
  const getAlertStatus = (alert: SecurityAlert): string => {
    return alert.status;
  };

  const fetchAlerts = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');

      if (!token) {
        console.error('No authentication token found');
        setLoading(false);
        return;
      }

      const response = await fetch(createApiUrl(API_CONFIG.ENDPOINTS.ALERTS?.LIST || '/api/alerts'), {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success && data.data) {
          // Handle standard API response format or nested format if needed
          const alertsData = Array.isArray(data.data) ? data.data : (data.data.data || []);
          setAlerts(alertsData);
        } else {
          console.error('Failed to fetch alerts:', data.message);
          setAlerts([]);
        }
      } else {
        console.error('Failed to fetch alerts:', response.statusText);
        setAlerts([]);
      }
    } catch (error) {
      console.error('Error fetching alerts:', error);
      setAlerts([]);
    } finally {
      setLoading(false);
    }
  };

  const handleAcknowledgeAlert = async (alertId: string) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(createApiUrl(`/api/alerts/${alertId}/acknowledge`), {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        console.log('Alert acknowledged successfully');
        await fetchAlerts(); // Refresh alerts
      } else {
        const errorData = await response.text();
        console.error('Failed to acknowledge alert:', errorData);
        window.alert('Failed to acknowledge alert. Please try again.');
      }
    } catch (error) {
      console.error('Error acknowledging alert:', error);
      window.alert('Error acknowledging alert. Please check your connection.');
    }
  };

  const handleResolveAlert = async (alertId: string, resolutionNotes?: string) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(createApiUrl(`/api/alerts/${alertId}/resolve`), {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          resolutionNotes: resolutionNotes || 'Resolved from alert manager',
          category: 'manual_resolution'
        })
      });

      if (response.ok) {
        console.log('Alert resolved successfully');
        await fetchAlerts(); // Refresh alerts
      } else {
        const errorData = await response.text();
        console.error('Failed to resolve alert:', errorData);
        window.alert('Failed to resolve alert. Please try again.');
      }
    } catch (error) {
      console.error('Error resolving alert:', error);
      window.alert('Error resolving alert. Please check your connection.');
    }
  };

  const handleEditAlert = (alert: any) => {
    console.log('Edit alert:', alert.alertId);
    // TODO: Open edit modal
    window.alert('Edit functionality will be implemented in the next phase');
  };

  const handleViewAlert = (alert: any) => {
    console.log('View alert details:', alert.alertId);
    // Show detailed view
    window.alert(`Alert Details:\nTitle: ${alert.title}\nSeverity: ${alert.severity}\nDescription: ${alert.description}\nSource: ${alert.sourceSystem || 'Unknown'}`);
  };

  useEffect(() => {
    fetchAlerts();
  }, []);

  // Filter alerts based on search and filters
  useEffect(() => {
    let filtered = alerts.filter(alert => {
      const matchesSearch = alert.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        alert.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        alert.sourceSystem?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        alert.sourceReference?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        alert.triggeredKeywords?.some(keyword =>
          keyword.toLowerCase().includes(searchTerm.toLowerCase())
        );

      const alertStatus = getAlertStatus(alert);
      const matchesStatus = statusFilter === 'all' || alertStatus === statusFilter;
      const matchesSeverity = severityFilter === 'all' || alert.severity === severityFilter;
      const matchesType = typeFilter === 'all' || alert.alertType === typeFilter;

      return matchesSearch && matchesStatus && matchesSeverity && matchesType;
    });

    setFilteredAlerts(filtered);
  }, [alerts, searchTerm, statusFilter, severityFilter, typeFilter]);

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

  // Statistics
  const totalAlerts = alerts.length;
  const openAlerts = alerts.filter(a => a.status === 'open').length;
  const criticalAlerts = alerts.filter(a => a.severity === 'critical').length;
  // Calculate avg response time if available, otherwise 0
  const avgResponseTime = 0;

  if (loading) {
    return <div className="min-h-screen bg-slate-900 flex items-center justify-center">
      <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-red-500"></div>
    </div>;
  }

  const handleExportAlerts = async () => {
    try {
      setLoading(true); // Optional: show loading state
      const token = localStorage.getItem('token');
      const queryParams = new URLSearchParams();
      if (searchTerm) queryParams.append('search', searchTerm);
      if (statusFilter !== 'all') queryParams.append('status', statusFilter);
      if (severityFilter !== 'all') queryParams.append('severity', severityFilter);
      if (typeFilter !== 'all') queryParams.append('alertType', typeFilter);

      const response = await fetch(createApiUrl('/api/alerts/export?' + queryParams.toString()), {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `security_alerts_${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      } else {
        console.error('Failed to export alerts');
        window.alert('Failed to export alerts');
      }
    } catch (error) {
      console.error('Error exporting alerts:', error);
      window.alert('Error exporting alerts');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      {/* Page Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-white via-red-200 to-orange-300 bg-clip-text text-transparent mb-2">
              Alert Management
            </h1>
            <p className="text-slate-400 text-lg">Security Operations Center - Real-time Alert Monitoring</p>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={handleExportAlerts}
              className="flex items-center gap-2 px-4 py-3 bg-green-500/10 hover:bg-green-500/20 text-green-400 hover:text-green-300 rounded-xl transition-all duration-200 border border-green-500/30"
            >
              <Download className="w-5 h-5" /> // Using RefreshCw icon temporarily or need to import Download
              Export CSV
            </button>
            <button
              onClick={fetchAlerts}
              className="flex items-center gap-2 px-4 py-3 bg-slate-800/50 hover:bg-slate-700/50 text-slate-300 hover:text-white rounded-xl transition-all duration-200 border border-slate-600/30"
            >
              <RefreshCw className="w-5 h-5" />
              Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Enhanced Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center">
              <AlertTriangle className="w-6 h-6 text-white" />
            </div>
            <div className="text-blue-400 text-sm font-medium">
              24h period
            </div>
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
            <div className="text-red-400 text-sm font-medium">
              Needs attention
            </div>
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
            <h3 className="text-3xl font-bold text-white mb-1">{avgResponseTime.toFixed(0)}m</h3>
            <p className="text-slate-400 font-medium">Avg Response</p>
            <p className="text-xs text-slate-500 mt-1">Resolution time</p>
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
                placeholder="Search alerts by title, description, or ID..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-12 pr-4 py-3 w-full bg-slate-700/50 border border-slate-600/50 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
              />
            </div>
          </div>

          <div className="flex gap-4">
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
            </select>
          </div>
        </div>

        {/* Enhanced Alerts Grid */}
        <div className="space-y-4">
          {filteredAlerts.length === 0 ? (
            <div className="text-center py-12">
              <AlertTriangle className="w-16 h-16 text-slate-600 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-slate-300 mb-2">No alerts found</h3>
              <p className="text-slate-500">Try adjusting your search filters or create a new alert</p>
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
                      <div className="flex items-center gap-3 mb-3">
                        <h3 className="text-xl font-bold text-white truncate">{alert.title}</h3>
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${getSeverityBadgeColor(alert.severity)}`}>
                          {alert.severity.toUpperCase()}
                        </span>
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(getAlertStatus(alert))}`}>
                          {getAlertStatus(alert).replace('_', ' ').toUpperCase()}
                        </span>
                        <span className="px-3 py-1 bg-slate-600/50 text-slate-300 rounded-full text-sm font-medium">
                          {alert.priority || 'Normal'}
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
                          <div className="text-white font-medium truncate" title={alert.sourceReference}>{alert.sourceReference || 'N/A'}</div>
                        </div>
                        <div>
                          <span className="text-slate-400">Assigned To</span>
                          <div className="text-white font-medium">
                            {alert.assignedTo?.username || 'Unassigned'}
                          </div>
                        </div>
                        <div>
                          <span className="text-slate-400">Created</span>
                          <div className="text-white font-medium">
                            {alert.createdAt ? new Date(alert.createdAt).toLocaleDateString() : 'Invalid Date'}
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
                      onClick={() => handleEditAlert(alert)}
                      className="p-2 text-slate-400 hover:text-blue-400 hover:bg-blue-500/10 rounded-xl transition-all duration-200"
                      title="Edit Alert"
                    >
                      <Edit3 className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => handleAcknowledgeAlert(alert.alertId)}
                      disabled={alert.status === 'acknowledged' || alert.status === 'resolved' || alert.status === 'closed'}
                      className={`p-2 rounded-xl transition-all duration-200 ${alert.status === 'acknowledged'
                        ? 'text-green-500 bg-green-500/20 cursor-not-allowed'
                        : 'text-slate-400 hover:text-green-400 hover:bg-green-500/10'
                        }`}
                      title={alert.status === 'acknowledged' ? "Already Acknowledged" : "Acknowledge Alert"}
                    >
                      <CheckCircle className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => handleResolveAlert(alert.alertId)}
                      disabled={alert.status === 'resolved' || alert.status === 'closed'}
                      className={`p-2 rounded-xl transition-all duration-200 ${alert.status === 'resolved'
                        ? 'text-purple-500 bg-purple-500/20 cursor-not-allowed'
                        : 'text-slate-400 hover:text-purple-400 hover:bg-purple-500/10'
                        }`}
                      title={alert.status === 'resolved' ? "Already Resolved" : "Resolve Alert"}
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
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default AlertManager;