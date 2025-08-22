/**
 * Ticket Service - Manages ticket operations and workflow
 * Handles ticket lifecycle, status updates, and integration with chat system
 */

import { Ticket, Message, User } from '../types';
import { DatabaseService } from './DatabaseService';
import { AIService } from './AIService';

export class TicketService {
  private static instance: TicketService;
  private db: DatabaseService;
  private ai: AIService;

  private constructor() {
    this.db = DatabaseService.getInstance();
    this.ai = AIService.getInstance();
  }

  public static getInstance(): TicketService {
    if (!TicketService.instance) {
      TicketService.instance = new TicketService();
    }
    return TicketService.instance;
  }

  /**
   * Create a new ticket from chat conversation
   */
  createTicketFromChat(
    userId: string,
    messages: Message[],
    customTitle?: string,
    customDescription?: string
  ): Promise<string> {
    return new Promise((resolve, reject) => {
      try {
        // Generate ticket details using AI
        const aiSummary = this.ai.generateTicketSummary(messages);
        
        // Analyze sentiment for priority adjustment
        const userMessages = messages.filter(m => m.sender === 'user');
        let avgSentiment = 0;
        
        if (userMessages.length > 0) {
          const sentiments = userMessages.map(m => this.ai.analyzeSentiment(m.content));
          avgSentiment = sentiments.reduce((sum, s) => sum + s.score, 0) / sentiments.length;
        }

        // Adjust priority based on sentiment (negative sentiment increases priority)
        let priority = aiSummary.priority;
        if (avgSentiment < -0.5 && priority === 'medium') {
          priority = 'high';
        } else if (avgSentiment < -0.8 && priority === 'high') {
          priority = 'urgent';
        }

        const ticketData = {
          title: customTitle || aiSummary.title,
          description: customDescription || aiSummary.description,
          status: 'open' as const,
          priority,
          category: aiSummary.category,
          userId,
          messages: [...messages],
          sentiment: avgSentiment > 0.2 ? 'positive' as const : 
                   avgSentiment < -0.2 ? 'negative' as const : 'neutral' as const
        };

        const ticketId = this.db.createTicket(ticketData);
        resolve(ticketId);
      } catch (error) {
        console.error('Error creating ticket:', error);
        reject(error);
      }
    });
  }

  /**
   * Get all tickets with filtering options
   */
  getTickets(filters?: {
    status?: string;
    priority?: string;
    category?: string;
    userId?: string;
    assignedAgent?: string;
  }): Ticket[] {
    try {
      let tickets = this.db.getTickets();

      if (filters) {
        if (filters.status) {
          tickets = tickets.filter(t => t.status === filters.status);
        }
        if (filters.priority) {
          tickets = tickets.filter(t => t.priority === filters.priority);
        }
        if (filters.category) {
          tickets = tickets.filter(t => t.category === filters.category);
        }
        if (filters.userId) {
          tickets = tickets.filter(t => t.userId === filters.userId);
        }
        if (filters.assignedAgent) {
          tickets = tickets.filter(t => t.assignedAgent === filters.assignedAgent);
        }
      }

      // Sort by priority and creation date
      const priorityOrder = { urgent: 4, high: 3, medium: 2, low: 1 };
      return tickets.sort((a, b) => {
        const priorityDiff = priorityOrder[b.priority] - priorityOrder[a.priority];
        if (priorityDiff !== 0) return priorityDiff;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
    } catch (error) {
      console.error('Error getting tickets:', error);
      return [];
    }
  }

  /**
   * Update ticket status
   */
  updateTicketStatus(ticketId: string, status: Ticket['status'], agentId?: string): boolean {
    try {
      const updates: Partial<Ticket> = { status };
      
      if (status === 'in-progress' && agentId) {
        updates.assignedAgent = agentId;
      }

      return this.db.updateTicket(ticketId, updates);
    } catch (error) {
      console.error('Error updating ticket status:', error);
      return false;
    }
  }

  /**
   * Add message to ticket
   */
  addTicketMessage(ticketId: string, message: Message): boolean {
    try {
      const ticket = this.db.getTicketById(ticketId);
      if (!ticket) return false;

      const updatedMessages = [...ticket.messages, message];
      return this.db.updateTicket(ticketId, { messages: updatedMessages });
    } catch (error) {
      console.error('Error adding ticket message:', error);
      return false;
    }
  }

  /**
   * Assign ticket to agent
   */
  assignTicket(ticketId: string, agentId: string): boolean {
    try {
      return this.db.updateTicket(ticketId, {
        assignedAgent: agentId,
        status: 'in-progress'
      });
    } catch (error) {
      console.error('Error assigning ticket:', error);
      return false;
    }
  }

  /**
   * Get ticket statistics
   */
  getTicketStats(): {
    total: number;
    byStatus: Record<string, number>;
    byPriority: Record<string, number>;
    byCategory: Record<string, number>;
    avgResolutionTime: number;
    satisfactionRate: number;
  } {
    try {
      const tickets = this.db.getTickets();
      
      const stats = {
        total: tickets.length,
        byStatus: {} as Record<string, number>,
        byPriority: {} as Record<string, number>,
        byCategory: {} as Record<string, number>,
        avgResolutionTime: 0,
        satisfactionRate: 0
      };

      // Count by status
      tickets.forEach(ticket => {
        stats.byStatus[ticket.status] = (stats.byStatus[ticket.status] || 0) + 1;
        stats.byPriority[ticket.priority] = (stats.byPriority[ticket.priority] || 0) + 1;
        stats.byCategory[ticket.category] = (stats.byCategory[ticket.category] || 0) + 1;
      });

      // Calculate average resolution time (for resolved/closed tickets)
      const resolvedTickets = tickets.filter(t => t.status === 'resolved' || t.status === 'closed');
      if (resolvedTickets.length > 0) {
        const totalTime = resolvedTickets.reduce((sum, ticket) => {
          const resolution = new Date(ticket.updatedAt).getTime();
          const created = new Date(ticket.createdAt).getTime();
          return sum + (resolution - created);
        }, 0);
        stats.avgResolutionTime = totalTime / resolvedTickets.length / (1000 * 60 * 60); // Convert to hours
      }

      // Calculate satisfaction rate
      const ratedTickets = tickets.filter(t => t.satisfaction !== undefined);
      if (ratedTickets.length > 0) {
        const totalSatisfaction = ratedTickets.reduce((sum, t) => sum + (t.satisfaction || 0), 0);
        stats.satisfactionRate = (totalSatisfaction / ratedTickets.length / 5) * 100; // Convert to percentage
      }

      return stats;
    } catch (error) {
      console.error('Error getting ticket stats:', error);
      return {
        total: 0,
        byStatus: {},
        byPriority: {},
        byCategory: {},
        avgResolutionTime: 0,
        satisfactionRate: 0
      };
    }
  }
}