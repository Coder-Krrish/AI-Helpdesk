/**
 * Ticket Manager Component - Comprehensive ticket management interface
 * Features ticket listing, filtering, status updates, and detailed views
 */

import React, { useState, useEffect } from 'react';
import { 
  Ticket, 
  Calendar, 
  User, 
  AlertCircle, 
  Clock, 
  CheckCircle, 
  XCircle,
  Filter,
  Search,
  Plus,
  MessageSquare,
  TrendingUp,
  Users
} from 'lucide-react';
import { Ticket as TicketType, Message } from '../../types';
import { TicketService } from '../../services/TicketService';
import { DatabaseService } from '../../services/DatabaseService';

export const TicketManager: React.FC = () => {
  const [tickets, setTickets] = useState<TicketType[]>([]);
  const [filteredTickets, setFilteredTickets] = useState<TicketType[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<TicketType | null>(null);
  const [filters, setFilters] = useState({
    status: 'all',
    priority: 'all',
    category: 'all'
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');
  const [stats, setStats] = useState<any>({});
  const [newMessage, setNewMessage] = useState('');

  const ticketService = TicketService.getInstance();
  const db = DatabaseService.getInstance();

  useEffect(() => {
    loadTickets();
    loadStats();
  }, []);

  useEffect(() => {
    filterTickets();
  }, [tickets, filters, searchQuery]);

  /**
   * Load tickets from service
   */
  const loadTickets = () => {
    try {
      setLoading(true);
      const ticketData = ticketService.getTickets();
      setTickets(ticketData);
      setError('');
    } catch (error) {
      console.error('Error loading tickets:', error);
      setError('Failed to load tickets. Please refresh the page.');
    } finally {
      setLoading(false);
    }
  };

  /**
   * Load ticket statistics
   */
  const loadStats = () => {
    try {
      const statistics = ticketService.getTicketStats();
      setStats(statistics);
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  /**
   * Filter tickets based on current filters
   */
  const filterTickets = () => {
    let filtered = tickets;

    // Apply filters
    if (filters.status !== 'all') {
      filtered = filtered.filter(ticket => ticket.status === filters.status);
    }
    if (filters.priority !== 'all') {
      filtered = filtered.filter(ticket => ticket.priority === filters.priority);
    }
    if (filters.category !== 'all') {
      filtered = filtered.filter(ticket => ticket.category === filters.category);
    }

    // Apply search
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(ticket =>
        ticket.title.toLowerCase().includes(query) ||
        ticket.description.toLowerCase().includes(query) ||
        ticket.id.toLowerCase().includes(query)
      );
    }

    setFilteredTickets(filtered);
  };

  /**
   * Update ticket status
   */
  const updateTicketStatus = async (ticketId: string, newStatus: TicketType['status']) => {
    try {
      const success = ticketService.updateTicketStatus(ticketId, newStatus, 'agent_1');
      if (success) {
        loadTickets();
        loadStats();
        if (selectedTicket?.id === ticketId) {
          const updatedTicket = ticketService.getTickets().find(t => t.id === ticketId);
          if (updatedTicket) {
            setSelectedTicket(updatedTicket);
          }
        }
      } else {
        setError('Failed to update ticket status');
      }
    } catch (error) {
      console.error('Error updating ticket:', error);
      setError('Failed to update ticket status');
    }
  };

  /**
   * Add message to ticket
   */
  const addTicketMessage = () => {
    if (!selectedTicket || !newMessage.trim()) return;

    const message: Message = {
      id: `msg_${Date.now()}`,
      content: newMessage.trim(),
      sender: 'agent',
      timestamp: new Date(),
      type: 'text'
    };

    const success = ticketService.addTicketMessage(selectedTicket.id, message);
    if (success) {
      const updatedTicket = ticketService.getTickets().find(t => t.id === selectedTicket.id);
      if (updatedTicket) {
        setSelectedTicket(updatedTicket);
        setNewMessage('');
        loadTickets();
      }
    } else {
      setError('Failed to add message');
    }
  };

  /**
   * Get priority color classes
   */
  const getPriorityColor = (priority: string): string => {
    const colors = {
      low: 'bg-green-100 text-green-800',
      medium: 'bg-yellow-100 text-yellow-800',
      high: 'bg-orange-100 text-orange-800',
      urgent: 'bg-red-100 text-red-800'
    };
    return colors[priority as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  /**
   * Get status color classes
   */
  const getStatusColor = (status: string): string => {
    const colors = {
      open: 'bg-blue-100 text-blue-800',
      'in-progress': 'bg-yellow-100 text-yellow-800',
      resolved: 'bg-green-100 text-green-800',
      closed: 'bg-gray-100 text-gray-800'
    };
    return colors[status as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  /**
   * Get status icon
   */
  const getStatusIcon = (status: string) => {
    const icons = {
      open: <AlertCircle size={16} />,
      'in-progress': <Clock size={16} />,
      resolved: <CheckCircle size={16} />,
      closed: <XCircle size={16} />
    };
    return icons[status as keyof typeof icons] || <AlertCircle size={16} />;
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-lg p-8">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Tickets</p>
              <p className="text-2xl font-bold text-gray-900">{stats.total || 0}</p>
            </div>
            <Ticket className="text-blue-500" size={24} />
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Open Tickets</p>
              <p className="text-2xl font-bold text-orange-600">{stats.byStatus?.open || 0}</p>
            </div>
            <AlertCircle className="text-orange-500" size={24} />
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">In Progress</p>
              <p className="text-2xl font-bold text-yellow-600">{stats.byStatus?.['in-progress'] || 0}</p>
            </div>
            <Clock className="text-yellow-500" size={24} />
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Resolved</p>
              <p className="text-2xl font-bold text-green-600">{stats.byStatus?.resolved || 0}</p>
            </div>
            <CheckCircle className="text-green-500" size={24} />
          </div>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Ticket List */}
        <div className="flex-1 bg-white rounded-lg shadow-lg overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-500 to-purple-600 text-white p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <Ticket size={28} />
                <h2 className="text-2xl font-bold">Support Tickets</h2>
              </div>
            </div>
          </div>

          {/* Filters */}
          <div className="p-6 border-b border-gray-200">
            <div className="flex flex-col sm:flex-row gap-4 mb-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                <input
                  type="text"
                  placeholder="Search tickets..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <select
                value={filters.status}
                onChange={(e) => setFilters({...filters, status: e.target.value})}
                className="px-3 py-1 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Status</option>
                <option value="open">Open</option>
                <option value="in-progress">In Progress</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>

              <select
                value={filters.priority}
                onChange={(e) => setFilters({...filters, priority: e.target.value})}
                className="px-3 py-1 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Priority</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>

              <select
                value={filters.category}
                onChange={(e) => setFilters({...filters, category: e.target.value})}
                className="px-3 py-1 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Categories</option>
                <option value="General">General</option>
                <option value="Account">Account</option>
                <option value="Technical">Technical</option>
                <option value="Billing">Billing</option>
              </select>
            </div>

            <div className="mt-4 text-sm text-gray-600">
              Showing {filteredTickets.length} of {tickets.length} tickets
            </div>
          </div>

          {/* Ticket List */}
          <div className="max-h-96 overflow-y-auto">
            {filteredTickets.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                <Ticket size={48} className="mx-auto mb-4 opacity-50" />
                <h3 className="text-lg font-medium mb-2">No tickets found</h3>
                <p>No tickets match your current filters</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-200">
                {filteredTickets.map((ticket) => (
                  <div
                    key={ticket.id}
                    className={`p-6 hover:bg-gray-50 cursor-pointer transition-colors ${
                      selectedTicket?.id === ticket.id ? 'bg-blue-50 border-r-4 border-blue-500' : ''
                    }`}
                    onClick={() => setSelectedTicket(ticket)}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <h3 className="font-medium text-gray-900 mb-1">
                          {ticket.title}
                        </h3>
                        <p className="text-sm text-gray-600 mb-2">
                          #{ticket.id.slice(-8)} • {ticket.description.substring(0, 100)}...
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <span className={`px-2 py-1 text-xs rounded-full flex items-center space-x-1 ${getStatusColor(ticket.status)}`}>
                          {getStatusIcon(ticket.status)}
                          <span className="capitalize">{ticket.status.replace('-', ' ')}</span>
                        </span>
                        <span className={`px-2 py-1 text-xs rounded-full capitalize ${getPriorityColor(ticket.priority)}`}>
                          {ticket.priority}
                        </span>
                        <span className="px-2 py-1 text-xs rounded-full bg-gray-100 text-gray-800">
                          {ticket.category}
                        </span>
                      </div>
                      <div className="flex items-center space-x-4 text-sm text-gray-500">
                        <div className="flex items-center space-x-1">
                          <MessageSquare size={14} />
                          <span>{ticket.messages.length}</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <Calendar size={14} />
                          <span>{new Date(ticket.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Ticket Detail */}
        {selectedTicket && (
          <div className="w-full lg:w-96 bg-white rounded-lg shadow-lg overflow-hidden">
            {/* Header */}
            <div className="bg-gray-50 border-b border-gray-200 p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-gray-900">
                  Ticket #{selectedTicket.id.slice(-8)}
                </h3>
                <select
                  value={selectedTicket.status}
                  onChange={(e) => updateTicketStatus(selectedTicket.id, e.target.value as TicketType['status'])}
                  className="px-2 py-1 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-blue-500"
                >
                  <option value="open">Open</option>
                  <option value="in-progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                  <option value="closed">Closed</option>
                </select>
              </div>
              
              <h4 className="font-medium text-gray-900 mb-2">{selectedTicket.title}</h4>
              
              <div className="flex flex-wrap gap-2 mb-3">
                <span className={`px-2 py-1 text-xs rounded-full flex items-center space-x-1 ${getStatusColor(selectedTicket.status)}`}>
                  {getStatusIcon(selectedTicket.status)}
                  <span className="capitalize">{selectedTicket.status.replace('-', ' ')}</span>
                </span>
                <span className={`px-2 py-1 text-xs rounded-full capitalize ${getPriorityColor(selectedTicket.priority)}`}>
                  {selectedTicket.priority}
                </span>
              </div>
              
              <p className="text-sm text-gray-600">{selectedTicket.description}</p>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto max-h-64 p-4 space-y-4">
              {selectedTicket.messages.map((message) => (
                <div key={message.id} className="flex items-start space-x-3">
                  <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                    message.sender === 'user' ? 'bg-blue-100' : 'bg-green-100'
                  }`}>
                    <User size={16} className={message.sender === 'user' ? 'text-blue-600' : 'text-green-600'} />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-1">
                      <span className="text-sm font-medium text-gray-900 capitalize">
                        {message.sender}
                      </span>
                      <span className="text-xs text-gray-500">
                        {message.timestamp.toLocaleString()}
                      </span>
                    </div>
                    <p className="text-sm text-gray-700">{message.content}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Message Input */}
            <div className="border-t border-gray-200 p-4">
              <div className="flex space-x-2">
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Add a message..."
                  className="flex-1 px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                  onKeyPress={(e) => e.key === 'Enter' && addTicketMessage()}
                />
                <button
                  onClick={addTicketMessage}
                  disabled={!newMessage.trim()}
                  className="px-3 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm"
                >
                  Send
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Error Display */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded flex items-center space-x-2">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
};