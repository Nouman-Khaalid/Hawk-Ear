import React, { useState, useEffect } from 'react';
import { 
  Radio, 
  Camera, 
  Mic, 
  Play, 
  Square, 
  Pause,
  Settings,
  Trash2,
  Eye,
  Plus,
  RefreshCw,
  ArrowLeft,
  LogOut,
  Bell,
  Users,
  Activity,
  MoreHorizontal,
  ChevronDown,
  Search,
  Filter,
  Volume2,
  Wifi,
  Monitor,
  Server,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Clock,
  Zap,
  MapPin
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface AudioStream {
  streamId: string;
  source: 'websocket' | 'rtsp';
  deviceId: string;
  status: 'active' | 'inactive' | 'reconnecting' | 'error' | 'maintenance';
  metadata: {
    sampleRate: number;
    channels: number;
    bitDepth: number;
    codec: string;
    rtspUrl?: string;
    cameraName?: string;
    location?: string;
    deviceId?: string;
    [key: string]: any;
  };
  userId?: string;
  healthMetrics?: {
    streamId: string;
    lastHeartbeat: Date;
    lastActivity: Date;
    errorCount: number;
    reconnectAttempts: number;
    totalUptime: number;
    dataReceived: number;
    averageLatency: number;
  };
  statistics?: {
    streamId: string;
    totalChunks: number;
    totalDuration: number;
    averageChunkSize: number;
    lastProcessedAt: Date;
    processingErrors: number;
  };
}

interface StreamManagerProps {
  // Remove onNavigate prop as we're using Layout component now
}

const StreamManager: React.FC<StreamManagerProps> = () => {
  const { user } = useAuth();
  const [streams, setStreams] = useState<AudioStream[]>([]);
  const [filteredStreams, setFilteredStreams] = useState<AudioStream[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [showCreateModal, setShowCreateModal] = useState(false);

  const fetchStreams = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      
      if (!token) {
        console.error('No authentication token found');
        setLoading(false);
        return;
      }

      const response = await fetch('http://127.0.0.1:3002/api/streams', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success && data.data) {
          setStreams(data.data.streams || []);
        } else {
          console.error('Failed to fetch streams:', data.message);
          setStreams([]);
        }
      } else {
        console.error('Failed to fetch streams:', response.statusText);
        setStreams([]);
      }
    } catch (error) {
      console.error('Error fetching streams:', error);
      setStreams([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStreams();
  }, []);

  // Filter streams based on search and filters
  useEffect(() => {
    let filtered = streams.filter(stream => {
      const matchesSearch = stream.deviceId.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           stream.metadata.cameraName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           stream.metadata.location?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           stream.streamId.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesStatus = statusFilter === 'all' || stream.status === statusFilter;
      const matchesType = typeFilter === 'all' || stream.source === typeFilter;
      
      return matchesSearch && matchesStatus && matchesType;
    });
    
    setFilteredStreams(filtered);
  }, [streams, searchTerm, statusFilter, typeFilter]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-gradient-to-r from-green-500 to-emerald-500 text-white';
      case 'inactive':
        return 'bg-gradient-to-r from-gray-500 to-slate-500 text-white';
      case 'error':
        return 'bg-gradient-to-r from-red-500 to-pink-500 text-white';
      case 'connecting':
        return 'bg-gradient-to-r from-yellow-500 to-orange-500 text-white';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active':
        return <CheckCircle className="w-4 h-4" />;
      case 'inactive':
        return <XCircle className="w-4 h-4" />;
      case 'error':
        return <AlertTriangle className="w-4 h-4" />;
      case 'reconnecting':
        return <Clock className="w-4 h-4" />;
      case 'maintenance':
        return <Clock className="w-4 h-4" />;
      default:
        return null;
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'rtsp':
        return <Camera className="w-5 h-5" />;
      case 'websocket':
        return <Mic className="w-5 h-5" />;
      default:
        return <Monitor className="w-5 h-5" />;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'rtsp':
        return 'bg-gradient-to-r from-blue-500 to-cyan-500 text-white';
      case 'websocket':
        return 'bg-gradient-to-r from-purple-500 to-indigo-500 text-white';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  // Stream statistics
  const streamStats = {
    total: streams.length,
    active: streams.filter(s => s.status === 'active').length,
    rtsp: streams.filter(s => s.source === 'rtsp').length,
    websocket: streams.filter(s => s.source === 'websocket').length,
    errors: streams.filter(s => s.status === 'error').length
  };

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'inactive':
        return 'bg-slate-500/20 text-slate-400 border-slate-500/30';
      case 'error':
        return 'bg-red-500/20 text-red-400 border-red-500/30';
      case 'connecting':
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      default:
        return 'bg-slate-500/20 text-slate-400 border-slate-500/30';
    }
  };

  const getQualityColor = (quality: string) => {
    switch (quality) {
      case 'high':
        return 'bg-green-500/20 text-green-400';
      case 'medium':
        return 'bg-yellow-500/20 text-yellow-400';
      case 'low':
        return 'bg-red-500/20 text-red-400';
      default:
        return 'bg-slate-500/20 text-slate-400';
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      {/* Page Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-white via-blue-200 to-cyan-300 bg-clip-text text-transparent mb-2">
              Stream Management
            </h1>
            <p className="text-slate-400 text-lg">Audio Surveillance Control - Real-time Stream Monitoring</p>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setShowCreateModal(true)}
              className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white rounded-xl font-medium transition-all duration-200 shadow-lg shadow-blue-500/25"
            >
              <Plus className="w-5 h-5" />
              Add Stream
            </button>
            <button className="flex items-center gap-2 px-4 py-3 bg-slate-800/50 hover:bg-slate-700/50 text-slate-300 hover:text-white rounded-xl transition-all duration-200 border border-slate-600/30">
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
              <Radio className="w-6 h-6 text-white" />
            </div>
            <div className="text-blue-400 text-sm font-medium">
              All streams
            </div>
          </div>
          <div>
            <h3 className="text-3xl font-bold text-white mb-1">{streamStats.total}</h3>
            <p className="text-slate-400 font-medium">Total Streams</p>
            <p className="text-xs text-slate-500 mt-1">Active monitoring</p>
          </div>
        </div>

        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-green-600 rounded-xl flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-white" />
            </div>
            <div className="text-green-400 text-sm font-medium">
              {streamStats.total > 0 ? Math.round((streamStats.active / streamStats.total) * 100) : 0}% active
            </div>
          </div>
          <div>
            <h3 className="text-3xl font-bold text-white mb-1">{streamStats.active}</h3>
            <p className="text-slate-400 font-medium">Active Streams</p>
            <p className="text-xs text-slate-500 mt-1">Currently live</p>
          </div>
        </div>

        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-red-600 rounded-xl flex items-center justify-center">
              <XCircle className="w-6 h-6 text-white" />
            </div>
          </div>
          <div>
            <h3 className="text-3xl font-bold text-white mb-1">{streamStats.errors}</h3>
            <p className="text-slate-400 font-medium">Error Streams</p>
            <p className="text-xs text-slate-500 mt-1">Need attention</p>
          </div>
        </div>

        <div className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 backdrop-blur-xl rounded-2xl p-6 border border-slate-700/50 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl flex items-center justify-center">
              <Zap className="w-6 h-6 text-white" />
            </div>
          </div>
          <div>
            <h3 className="text-3xl font-bold text-white mb-1">{streamStats.rtsp + streamStats.websocket}</h3>
            <p className="text-slate-400 font-medium">Stream Sources</p>
            <p className="text-xs text-slate-500 mt-1">{streamStats.rtsp} RTSP, {streamStats.websocket} WebSocket</p>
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
                placeholder="Search streams by name or location..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-12 pr-4 py-3 w-full bg-slate-700/50 border border-slate-600/50 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
          
          <div className="flex gap-4">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-3 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500 min-w-[140px]"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="error">Error</option>
              <option value="reconnecting">Reconnecting</option>
              <option value="maintenance">Maintenance</option>
            </select>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-4 py-3 bg-slate-700/50 border border-slate-600/50 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500 min-w-[140px]"
            >
              <option value="all">All Types</option>
              <option value="rtsp">RTSP</option>
              <option value="websocket">WebSocket</option>
            </select>
          </div>
        </div>

        {/* Enhanced Streams Grid */}
        <div className="grid gap-4">
          {filteredStreams.length === 0 ? (
            <div className="text-center py-12">
              <Radio className="w-16 h-16 text-slate-600 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-slate-300 mb-2">No streams found</h3>
              <p className="text-slate-500">Try adjusting your search filters or add new streams</p>
            </div>
          ) : (
            filteredStreams.map((stream) => (
              <div key={stream.streamId} className="bg-slate-700/30 border border-slate-600/30 rounded-xl p-6 hover:bg-slate-700/50 transition-all duration-200">
                <div className="flex items-center justify-between">
                  {/* Stream Info */}
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${getStatusColor(stream.status)}`}>
                      {getTypeIcon(stream.source)}
                    </div>
                    
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-xl font-bold text-white">{stream.metadata.cameraName || stream.deviceId}</h3>
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${getStatusBadgeColor(stream.status)}`}>
                          {getStatusIcon(stream.status)}
                          <span className="ml-1">{stream.status.toUpperCase()}</span>
                        </span>
                        <span className={`px-3 py-1 rounded-full text-sm font-medium text-white ${getTypeColor(stream.source)}`}>
                          {stream.source.toUpperCase()}
                        </span>
                      </div>
                      
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <span className="text-slate-400">Device ID</span>
                          <div className="text-white font-semibold">{stream.deviceId}</div>
                        </div>
                        <div>
                          <span className="text-slate-400">Location</span>
                          <div className="text-white font-semibold">{stream.metadata.location || 'Unknown'}</div>
                        </div>
                        <div>
                          <span className="text-slate-400">Sample Rate</span>
                          <div className="text-white font-semibold">{stream.metadata.sampleRate ? `${stream.metadata.sampleRate} Hz` : 'N/A'}</div>
                        </div>
                        <div>
                          <span className="text-slate-400">Channels</span>
                          <div className="text-white font-semibold">{stream.metadata.channels || 'N/A'}</div>
                        </div>
                      </div>
                      
                      {stream.healthMetrics && (
                        <div className="mt-3 pt-3 border-t border-slate-600/30">
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
                            <div>
                              <span className="text-slate-400">Errors</span>
                              <div className="text-red-400 font-semibold">{stream.healthMetrics.errorCount}</div>
                            </div>
                            <div>
                              <span className="text-slate-400">Data Received</span>
                              <div className="text-green-400 font-semibold">{(stream.healthMetrics.dataReceived / 1024 / 1024).toFixed(1)} MB</div>
                            </div>
                            <div>
                              <span className="text-slate-400">Avg Latency</span>
                              <div className="text-blue-400 font-semibold">{stream.healthMetrics.averageLatency.toFixed(0)}ms</div>
                            </div>
                            <div>
                              <span className="text-slate-400">Last Activity</span>
                              <div className="text-slate-300 font-semibold">{new Date(stream.healthMetrics.lastActivity).toLocaleTimeString()}</div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center gap-2">
                    {stream.status === 'active' ? (
                      <button className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-all duration-200">
                        <Square className="w-5 h-5" />
                      </button>
                    ) : (
                      <button className="p-2 text-slate-400 hover:text-green-400 hover:bg-green-500/10 rounded-xl transition-all duration-200">
                        <Play className="w-5 h-5" />
                      </button>
                    )}
                    <button className="p-2 text-slate-400 hover:text-blue-400 hover:bg-blue-500/10 rounded-xl transition-all duration-200">
                      <Settings className="w-5 h-5" />
                    </button>
                    <button className="p-2 text-slate-400 hover:text-purple-400 hover:bg-purple-500/10 rounded-xl transition-all duration-200">
                      <Eye className="w-5 h-5" />
                    </button>
                    <button className="p-2 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-all duration-200">
                      <Trash2 className="w-5 h-5" />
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

export default StreamManager;
