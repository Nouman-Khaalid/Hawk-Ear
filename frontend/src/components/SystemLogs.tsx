import React, { useState, useEffect } from 'react';
import { Search, Calendar, Clock, User, Activity, Settings, AlertTriangle, Users, Camera, Hash, Monitor, FileText, Mail } from 'lucide-react';
import { createApiUrl } from '../config/api';

interface LogEntry {
  id: string;
  timestamp: string;
  user: string;
  action: string;
  component: string;
  ipAddress: string;
  details: string;
  severity: 'info' | 'warning' | 'error' | 'critical';
  category: 'user_activity' | 'system_update' | 'settings_change' | 'security_event' | 'alert';
}

interface SystemLogsProps {
  onNavigate?: (page: 'dashboard' | 'live-dashboard' | 'user-management' | 'alerts' | 'streams' | 'keywords' | 'settings' | 'logs') => void;
}

const SystemLogs: React.FC<SystemLogsProps> = ({ onNavigate }) => {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [componentFilter, setComponentFilter] = useState('all');
  const [actionFilter, setActionFilter] = useState('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [isExporting, setIsExporting] = useState(false);

  // Sample log data - replace with actual API call
  const sampleLogs: LogEntry[] = [
    {
      id: '1',
      timestamp: '2025-10-13T09:15:22',
      user: 'John Carter',
      action: 'User Login',
      component: 'Authentication',
      ipAddress: '192.168.1.45',
      details: 'Successful login',
      severity: 'info',
      category: 'user_activity'
    },
    {
      id: '2',
      timestamp: '2025-10-13T09:15:07',
      user: 'Sarah Lin',
      action: 'Alert Acknowledged',
      component: 'Alert System',
      ipAddress: '192.168.1.52',
      details: 'Alert #ALT-451 marked as reviewed',
      severity: 'info',
      category: 'alert'
    },
    {
      id: '3',
      timestamp: '2025-10-13T09:20:33',
      user: 'Jarah Later',
      action: 'Settings Changed',
      component: 'Keyword Engine',
      ipAddress: '192.168.1.45',
      details: 'Adjusted keyword sensitivity from 70% → 85%',
      severity: 'warning',
      category: 'settings_change'
    },
    {
      id: '4',
      timestamp: '2025-10-13T09:28:10',
      user: 'Admin Bot',
      action: 'System Update',
      component: 'Core Service',
      ipAddress: '127.0.0.1',
      details: 'Maintenance patch deployed',
      severity: 'info',
      category: 'system_update'
    },
    {
      id: '5',
      timestamp: '2025-10-13T09:35:04',
      user: 'Sarah Lin',
      action: 'Invitation Sent',
      component: 'User Management',
      ipAddress: '192.168.1.52',
      details: 'Invited new user: alex@hawkeysystem.com',
      severity: 'info',
      category: 'user_activity'
    },
    {
      id: '6',
      timestamp: '2025-10-13T08:45:22',
      user: 'System Monitor',
      action: 'Security Alert',
      component: 'Alert System',
      ipAddress: '10.0.0.1',
      details: 'Critical threat keyword detected in audio stream',
      severity: 'critical',
      category: 'security_event'
    },
    {
      id: '7',
      timestamp: '2025-10-13T08:30:15',
      user: 'Mike Johnson',
      action: 'Stream Configuration',
      component: 'Audio Processing',
      ipAddress: '192.168.1.78',
      details: 'Modified audio stream settings for Building A',
      severity: 'warning',
      category: 'settings_change'
    },
    {
      id: '8',
      timestamp: '2025-10-13T08:15:08',
      user: 'Emma Davis',
      action: 'Keyword Added',
      component: 'Keyword Engine',
      ipAddress: '192.168.1.34',
      details: 'Added new critical keyword: "evacuation"',
      severity: 'warning',
      category: 'settings_change'
    }
  ];
  useEffect(() => {
    // Fetch logs from API
    const fetchLogs = async () => {
      setLoading(true);
      try {
        const token = localStorage.getItem('token');
        const queryParams = new URLSearchParams();
        if (searchTerm) queryParams.append('search', searchTerm);
        if (componentFilter !== 'all') queryParams.append('component', componentFilter);
        if (actionFilter !== 'all') queryParams.append('action', actionFilter);
        if (fromDate) queryParams.append('fromDate', fromDate);
        if (toDate) queryParams.append('toDate', toDate);

        const response = await fetch(createApiUrl(`/api/logs?${queryParams.toString()}`), {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

        if (response.ok) {
          const data = await response.json();
          if (data.success) {
            setLogs(data.data.logs || []);
          } else {
            console.error('Failed to fetch logs:', data.message);
            setLogs(sampleLogs);
          }
        } else {
          console.error('Failed to fetch logs:', response.statusText);
          setLogs(sampleLogs);
        }
      } catch (error) {
        console.error('Error fetching logs:', error);
        setLogs(sampleLogs);
      } finally {
        setLoading(false);
      }
    };

    fetchLogs();
  }, [searchTerm, componentFilter, actionFilter, fromDate, toDate]); // Added dependencies to refetch on filter change

  // Filter logs based on search criteria
  const filteredLogs = logs.filter(log => {
    const matchesSearch =
      log.user.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.component.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.details.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesComponent = componentFilter === 'all' || log.component.toLowerCase().includes(componentFilter.toLowerCase());
    const matchesAction = actionFilter === 'all' || log.action.toLowerCase().includes(actionFilter.toLowerCase());

    // Date filtering
    const logDate = new Date(log.timestamp);
    const fromDateTime = fromDate ? new Date(fromDate + 'T00:00:00') : null;
    const toDateTime = toDate ? new Date(toDate + 'T23:59:59') : null;
    const matchesDateRange =
      (!fromDateTime || logDate >= fromDateTime) &&
      (!toDateTime || logDate <= toDateTime);

    return matchesSearch && matchesComponent && matchesAction && matchesDateRange;
  });

  // Get severity color
  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'info': return 'text-green-400';
      case 'warning': return 'text-yellow-400';
      case 'error': return 'text-orange-400';
      case 'critical': return 'text-red-400';
      default: return 'text-slate-400';
    }
  };

  // Get category color
  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'user_activity': return <User className="w-4 h-4" />;
      case 'system_update': return <Settings className="w-4 h-4" />;
      case 'settings_change': return <Settings className="w-4 h-4" />;
      case 'security_event': return <AlertTriangle className="w-4 h-4" />;
      case 'alert': return <AlertTriangle className="w-4 h-4" />;
      default: return <Activity className="w-4 h-4" />;
    }
  };

  // Format timestamp
  const formatTimestamp = (timestamp: string) => {
    return new Date(timestamp).toLocaleString('en-US', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  // Export functions
  const exportToCSV = async () => {
    setIsExporting(true);
    try {
      const token = localStorage.getItem('token');
      const queryParams = new URLSearchParams();
      if (searchTerm) queryParams.append('search', searchTerm);
      if (componentFilter !== 'all') queryParams.append('component', componentFilter);
      if (actionFilter !== 'all') queryParams.append('action', actionFilter);
      if (fromDate) queryParams.append('fromDate', fromDate);
      if (toDate) queryParams.append('toDate', toDate);

      const response = await fetch(createApiUrl(`/api/logs/export?${queryParams.toString()}`), {
        headers: {
          'Authorization': `Bearer ${token}`,
        }
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `audit_logs_${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      } else {
        console.error('Failed to export logs');
      }
    } catch (error) {
      console.error('Error exporting logs:', error);
    } finally {
      setIsExporting(false);
    }
  };

  const exportToPDF = () => {
    setIsExporting(true);
    // Simple PDF generation - in a real app, use a proper PDF library
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>Hawk-Ear System Logs</title>
            <style>
              body { font-family: Arial, sans-serif; margin: 20px; }
              .header { text-align: center; margin-bottom: 20px; }
              table { width: 100%; border-collapse: collapse; }
              th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
              th { background-color: #f2f2f2; }
              .timestamp { font-family: monospace; }
            </style>
          </head>
          <body>
            <div class="header">
              <h1>Hawk-Ear System Logs</h1>
              <p>Generated on: ${new Date().toLocaleString()}</p>
            </div>
            <table>
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>User</th>
                  <th>Action</th>
                  <th>Component</th>
                  <th>IP Address</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                ${filteredLogs.map(log => `
                  <tr>
                    <td class="timestamp">${formatTimestamp(log.timestamp)}</td>
                    <td>${log.user}</td>
                    <td>${log.action}</td>
                    <td>${log.component}</td>
                    <td>${log.ipAddress}</td>
                    <td>${log.details}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </body>
        </html>
      `);
      printWindow.document.close();
      printWindow.print();
    }

    setTimeout(() => setIsExporting(false), 1000);
  };

  const uniqueComponents = [...new Set(logs.map(log => log.component))];
  const uniqueActions = [...new Set(logs.map(log => log.action))];

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading system logs...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      {/* Page Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-xl flex items-center justify-center">
              <Monitor className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-white via-blue-200 to-cyan-300 bg-clip-text text-transparent">
                Hawk-Ear | System Logs
              </h1>
              <p className="text-slate-400">Track all system events, user actions, and security alerts.</p>
            </div>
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
              <button
                onClick={() => onNavigate?.('settings')}
                className="px-3 py-2 text-slate-400 hover:text-white hover:bg-slate-700/50 rounded-md text-sm font-medium transition-all flex items-center gap-2"
              >
                <Settings className="w-4 h-4" />
                Settings
              </button>
              <button className="px-3 py-2 bg-blue-600 text-white rounded-md text-sm font-medium flex items-center gap-2">
                <Monitor className="w-4 h-4" />
                Logs
              </button>
            </nav>

            {/* Export Buttons */}
            <div className="flex items-center gap-2">
              <button
                onClick={exportToCSV}
                disabled={isExporting}
                className="px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg text-sm font-medium transition-colors flex items-center gap-2 disabled:opacity-50"
              >
                <FileText className="w-4 h-4" />
                Export CSV
              </button>
              <button
                onClick={exportToPDF}
                disabled={isExporting}
                className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg text-sm font-medium transition-colors flex items-center gap-2 disabled:opacity-50"
              >
                <Mail className="w-4 h-4" />
                Export PDF
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-slate-900/50 backdrop-blur-sm border border-slate-700/50 rounded-xl p-6 mb-8">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search logs..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-slate-800/50 border border-slate-600/50 rounded-lg text-white placeholder-slate-400 focus:border-blue-500/50 focus:outline-none"
            />
          </div>

          {/* Component Filter */}
          <select
            value={componentFilter}
            onChange={(e) => setComponentFilter(e.target.value)}
            className="px-4 py-3 bg-slate-800/50 border border-slate-600/50 rounded-lg text-white focus:border-blue-500/50 focus:outline-none"
          >
            <option value="all">Component</option>
            {uniqueComponents.map(component => (
              <option key={component} value={component}>{component}</option>
            ))}
          </select>

          {/* Action Filter */}
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="px-4 py-3 bg-slate-800/50 border border-slate-600/50 rounded-lg text-white focus:border-blue-500/50 focus:outline-none"
          >
            <option value="all">Action Type: All Actions</option>
            {uniqueActions.map(action => (
              <option key={action} value={action}>{action}</option>
            ))}
          </select>

          {/* From Date */}
          <div className="relative">
            <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-slate-800/50 border border-slate-600/50 rounded-lg text-white focus:border-blue-500/50 focus:outline-none"
              placeholder="From dd/yyyy"
            />
          </div>

          {/* To Date */}
          <div className="relative">
            <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-slate-800/50 border border-slate-600/50 rounded-lg text-white focus:border-blue-500/50 focus:outline-none"
              placeholder="To mm/dd/yyyy"
            />
          </div>
        </div>
      </div>

      {/* Recent System Activity Header */}
      <div className="mb-6">
        <h2 className="text-2xl font-semibold text-white">Recent System Activity</h2>
        <p className="text-slate-400 mt-1">
          Showing {filteredLogs.length} of {logs.length} log entries
        </p>
      </div>

      {/* Logs Table */}
      <div className="bg-slate-900/50 backdrop-blur-sm border border-slate-700/50 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-b border-slate-700/50">
              <tr className="bg-slate-800/30">
                <th className="text-left py-4 px-6 text-slate-300 font-medium">Timestamp</th>
                <th className="text-left py-4 px-6 text-slate-300 font-medium">User</th>
                <th className="text-left py-4 px-6 text-slate-300 font-medium">Action</th>
                <th className="text-left py-4 px-6 text-slate-300 font-medium">Component</th>
                <th className="text-left py-4 px-6 text-slate-300 font-medium">IP Address</th>
                <th className="text-left py-4 px-6 text-slate-300 font-medium">Details</th>
              </tr>
            </thead>
            <tbody>
              {filteredLogs.map((log, index) => (
                <tr key={log.id} className={`border-b border-slate-700/30 hover:bg-slate-800/30 transition-colors ${index % 2 === 0 ? 'bg-slate-800/10' : ''
                  }`}>
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-3">
                      <div className={`w-2 h-8 rounded-full flex-shrink-0 ${log.severity === 'critical' ? 'bg-red-500' :
                        log.severity === 'error' ? 'bg-orange-500' :
                          log.severity === 'warning' ? 'bg-yellow-500' : 'bg-green-500'
                        }`}></div>
                      <span className="text-slate-300 font-mono text-sm">
                        {formatTimestamp(log.timestamp)}
                      </span>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${getSeverityColor(log.severity).replace('text-', 'bg-')}`}></div>
                      <span className="text-white font-medium">{log.user}</span>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-2">
                      <div className={`p-1 rounded ${log.category === 'security_event' ? 'bg-red-500/10 text-red-400' :
                        log.category === 'settings_change' ? 'bg-orange-500/10 text-orange-400' :
                          log.category === 'system_update' ? 'bg-purple-500/10 text-purple-400' :
                            'bg-green-500/10 text-green-400'
                        }`}>
                        {getCategoryIcon(log.category)}
                      </div>
                      <span className="text-slate-300">{log.action}</span>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <span className="text-slate-300">{log.component}</span>
                  </td>
                  <td className="py-4 px-6">
                    <span className="text-slate-400 font-mono text-sm">{log.ipAddress}</span>
                  </td>
                  <td className="py-4 px-6">
                    <span className="text-slate-300">{log.details}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredLogs.length === 0 && (
          <div className="text-center py-12 text-slate-400">
            <Clock className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>No log entries found matching your criteria.</p>
            <p className="text-sm mt-2">Try adjusting your search filters or date range.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default SystemLogs;