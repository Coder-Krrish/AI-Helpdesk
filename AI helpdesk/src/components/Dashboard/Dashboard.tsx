/**
 * Dashboard Component - Main dashboard with analytics and overview
 * Features real-time metrics, charts, and system overview
 */

import React, { useState, useEffect } from 'react';
import { 
  BarChart3, 
  Users, 
  MessageSquare, 
  Ticket, 
  TrendingUp, 
  Clock,
  CheckCircle,
  AlertTriangle,
  Activity,
  Calendar
} from 'lucide-react';
import { TicketService } from '../../services/TicketService';
import { DatabaseService } from '../../services/DatabaseService';

interface DashboardStats {
  totalTickets: number;
  totalFAQs: number;
  totalSessions: number;
  ticketsByStatus: Record<string, number>;
  ticketsByPriority: Record<string, number>;
  recentActivity: Array<{
    id: string;
    type: 'ticket' | 'faq' | 'chat';
    title: string;
    timestamp: Date;
    status?: string;
  }>;
  satisfactionRate: number;
  avgResolutionTime: number;
}

export const Dashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats>({
    totalTickets: 0,
    totalFAQs: 0,
    totalSessions: 0,
    ticketsByStatus: {},
    ticketsByPriority: {},
    recentActivity: [],
    satisfactionRate: 0,
    avgResolutionTime: 0
  });
  const [loading, setLoading] = useState(true);
  const [timeframe, setTimeframe] = useState('7d');

  const ticketService = TicketService.getInstance();
  const db = DatabaseService.getInstance();

  useEffect(() => {
    loadDashboardData();
    // Refresh data every 30 seconds
    const interval = setInterval(loadDashboardData, 30000);
    return () => clearInterval(interval);
  }, [timeframe]);

  /**
   * Load all dashboard data
   */
  const loadDashboardData = async () => {
    try {
      setLoading(true);

      // Get ticket stats
      const ticketStats = ticketService.getTicketStats();
      const tickets = ticketService.getTickets();
      const faqs = db.getFAQs();
      const sessions = db.getChatSessions();

      // Calculate recent activity
      const recentActivity = [
        ...tickets.slice(0, 5).map(ticket => ({
          id: ticket.id,
          type: 'ticket' as const,
          title: ticket.title,
          timestamp: new Date(ticket.createdAt),
          status: ticket.status
        })),
        ...sessions.slice(0, 3).map(session => ({
          id: session.id,
          type: 'chat' as const,
          title: `Chat session started`,
          timestamp: new Date(session.startedAt)
        }))
      ].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
        .slice(0, 10);

      setStats({
        totalTickets: tickets.length,
        totalFAQs: faqs.length,
        totalSessions: sessions.length,
        ticketsByStatus: ticketStats.byStatus,
        ticketsByPriority: ticketStats.byPriority,
        recentActivity,
        satisfactionRate: ticketStats.satisfactionRate,
        avgResolutionTime: ticketStats.avgResolutionTime
      });

    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Get status color
   */
  const getStatusColor = (status: string): string => {
    const colors = {
      open: 'text-blue-600 bg-blue-100',
      'in-progress': 'text-yellow-600 bg-yellow-100',
      resolved: 'text-green-600 bg-green-100',
      closed: 'text-gray-600 bg-gray-100'
    };
    return colors[status as keyof typeof colors] || 'text-gray-600 bg-gray-100';
  };

  /**
   * Get priority color
   */
  const getPriorityColor = (priority: string): string => {
    const colors = {
      low: 'bg-green-500',
      medium: 'bg-yellow-500',
      high: 'bg-orange-500',
      urgent: 'bg-red-500'
    };
    return colors[priority as keyof typeof colors] || 'bg-gray-500';
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-white rounded-lg shadow p-6">
                <div className="h-4 bg-gray-200 rounded w-1/2 mb-2"></div>
                <div className="h-8 bg-gray-200 rounded w-1/3"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-600 mt-1">Welcome to your helpdesk overview</p>
        </div>
        
        <select
          value={timeframe}
          onChange={(e) => setTimeframe(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="24h">Last 24 hours</option>
          <option value="7d">Last 7 days</option>
          <option value="30d">Last 30 days</option>
          <option value="90d">Last 90 days</option>
        </select>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg shadow-lg p-6 transform hover:scale-105 transition-transform">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Tickets</p>
              <p className="text-3xl font-bold text-gray-900">{stats.totalTickets}</p>
              <p className="text-sm text-green-600 flex items-center mt-1">
                <TrendingUp size={14} className="mr-1" />
                +12% this week
              </p>
            </div>
            <div className="bg-blue-100 p-3 rounded-full">
              <Ticket className="text-blue-600" size={24} />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-lg p-6 transform hover:scale-105 transition-transform">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Active Chats</p>
              <p className="text-3xl font-bold text-gray-900">{stats.totalSessions}</p>
              <p className="text-sm text-blue-600 flex items-center mt-1">
                <Activity size={14} className="mr-1" />
                Real-time
              </p>
            </div>
            <div className="bg-green-100 p-3 rounded-full">
              <MessageSquare className="text-green-600" size={24} />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-lg p-6 transform hover:scale-105 transition-transform">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Satisfaction Rate</p>
              <p className="text-3xl font-bold text-gray-900">{stats.satisfactionRate.toFixed(1)}%</p>
              <p className="text-sm text-green-600 flex items-center mt-1">
                <CheckCircle size={14} className="mr-1" />
                Above target
              </p>
            </div>
            <div className="bg-yellow-100 p-3 rounded-full">
              <Users className="text-yellow-600" size={24} />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-lg p-6 transform hover:scale-105 transition-transform">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Avg Resolution</p>
              <p className="text-3xl font-bold text-gray-900">{stats.avgResolutionTime.toFixed(1)}h</p>
              <p className="text-sm text-orange-600 flex items-center mt-1">
                <Clock size={14} className="mr-1" />
                -5% this week
              </p>
            </div>
            <div className="bg-purple-100 p-3 rounded-full">
              <Clock className="text-purple-600" size={24} />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Ticket Status Chart */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-gray-900">Tickets by Status</h3>
            <BarChart3 className="text-gray-400" size={20} />
          </div>
          
          <div className="space-y-4">
            {Object.entries(stats.ticketsByStatus).map(([status, count]) => {
              const percentage = stats.totalTickets > 0 ? (count / stats.totalTickets * 100) : 0;
              return (
                <div key={status} className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <span className={`px-2 py-1 text-xs rounded-full capitalize ${getStatusColor(status)}`}>
                      {status.replace('-', ' ')}
                    </span>
                    <span className="text-sm text-gray-600">{count} tickets</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-20 bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-blue-500 h-2 rounded-full transition-all duration-500"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                    <span className="text-sm text-gray-500 w-12 text-right">
                      {percentage.toFixed(0)}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Priority Distribution */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-gray-900">Priority Distribution</h3>
            <AlertTriangle className="text-gray-400" size={20} />
          </div>
          
          <div className="space-y-4">
            {Object.entries(stats.ticketsByPriority).map(([priority, count]) => {
              const percentage = stats.totalTickets > 0 ? (count / stats.totalTickets * 100) : 0;
              return (
                <div key={priority} className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className={`w-3 h-3 rounded-full ${getPriorityColor(priority)}`} />
                    <span className="text-sm text-gray-900 capitalize">{priority}</span>
                    <span className="text-sm text-gray-600">{count} tickets</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-20 bg-gray-200 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full transition-all duration-500 ${getPriorityColor(priority)}`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                    <span className="text-sm text-gray-500 w-12 text-right">
                      {percentage.toFixed(0)}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-lg shadow-lg">
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900">Recent Activity</h3>
            <Activity className="text-gray-400" size={20} />
          </div>
        </div>
        
        <div className="max-h-96 overflow-y-auto">
          {stats.recentActivity.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              <Activity size={48} className="mx-auto mb-4 opacity-50" />
              <p>No recent activity</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {stats.recentActivity.map((activity) => (
                <div key={activity.id} className="p-4 hover:bg-gray-50 transition-colors">
                  <div className="flex items-center space-x-3">
                    <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                      activity.type === 'ticket' ? 'bg-blue-100' : 
                      activity.type === 'chat' ? 'bg-green-100' : 'bg-purple-100'
                    }`}>
                      {activity.type === 'ticket' ? (
                        <Ticket size={16} className="text-blue-600" />
                      ) : activity.type === 'chat' ? (
                        <MessageSquare size={16} className="text-green-600" />
                      ) : (
                        <Users size={16} className="text-purple-600" />
                      )}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-gray-900 truncate">
                        {activity.title}
                      </p>
                      <div className="flex items-center space-x-2 mt-1">
                        <span className="text-xs text-gray-500 flex items-center">
                          <Calendar size={12} className="mr-1" />
                          {activity.timestamp.toLocaleString()}
                        </span>
                        {activity.status && (
                          <span className={`px-2 py-0.5 text-xs rounded-full capitalize ${getStatusColor(activity.status)}`}>
                            {activity.status.replace('-', ' ')}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};