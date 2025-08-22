/**
 * Database Service - Simulates database operations using localStorage
 * Provides CRUD operations for all system entities with proper error handling
 */

import { Ticket, FAQ, ChatSession, Message, User } from '../types';

export class DatabaseService {
  private static instance: DatabaseService;
  
  private constructor() {
    this.initializeData();
  }

  public static getInstance(): DatabaseService {
    if (!DatabaseService.instance) {
      DatabaseService.instance = new DatabaseService();
    }
    return DatabaseService.instance;
  }

  /**
   * Initialize sample data if none exists
   */
  private initializeData(): void {
    try {
      if (!localStorage.getItem('helpdesk_faqs')) {
        const sampleFAQs: FAQ[] = [
          {
            id: '1',
            question: 'How do I reset my password?',
            answer: 'To reset your password, go to the login page and click "Forgot Password". Enter your email address and follow the instructions sent to your email.',
            category: 'Account',
            keywords: ['password', 'reset', 'forgot', 'login'],
            viewCount: 125,
            helpfulCount: 98,
            createdAt: new Date('2024-01-01')
          },
          {
            id: '2',
            question: 'How do I contact support?',
            answer: 'You can contact support through this chat system, email us at support@helpdesk.com, or call us at 1-800-SUPPORT during business hours.',
            category: 'General',
            keywords: ['contact', 'support', 'help', 'phone', 'email'],
            viewCount: 89,
            helpfulCount: 75,
            createdAt: new Date('2024-01-02')
          },
          {
            id: '3',
            question: 'What are your business hours?',
            answer: 'Our support team is available Monday through Friday, 9 AM to 6 PM EST. Emergency support is available 24/7 for critical issues.',
            category: 'General',
            keywords: ['hours', 'business', 'time', 'availability', 'emergency'],
            viewCount: 67,
            helpfulCount: 58,
            createdAt: new Date('2024-01-03')
          }
        ];
        localStorage.setItem('helpdesk_faqs', JSON.stringify(sampleFAQs));
      }

      if (!localStorage.getItem('helpdesk_users')) {
        const sampleUsers: User[] = [
          {
            id: 'user_1',
            name: 'John Doe',
            email: 'john.doe@example.com',
            role: 'user'
          },
          {
            id: 'agent_1',
            name: 'Sarah Agent',
            email: 'sarah.agent@helpdesk.com',
            role: 'agent'
          },
          {
            id: 'admin_1',
            name: 'Admin User',
            email: 'admin@helpdesk.com',
            role: 'admin'
          }
        ];
        localStorage.setItem('helpdesk_users', JSON.stringify(sampleUsers));
      }

      // Initialize empty collections if they don't exist
      if (!localStorage.getItem('helpdesk_tickets')) {
        localStorage.setItem('helpdesk_tickets', JSON.stringify([]));
      }
      if (!localStorage.getItem('helpdesk_sessions')) {
        localStorage.setItem('helpdesk_sessions', JSON.stringify([]));
      }
    } catch (error) {
      console.error('Error initializing data:', error);
    }
  }

  /**
   * Generic CRUD operations
   */
  private getCollection<T>(key: string): T[] {
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error(`Error getting collection ${key}:`, error);
      return [];
    }
  }

  private saveCollection<T>(key: string, data: T[]): boolean {
    try {
      localStorage.setItem(key, JSON.stringify(data));
      return true;
    } catch (error) {
      console.error(`Error saving collection ${key}:`, error);
      return false;
    }
  }

  /**
   * FAQ Operations
   */
  getFAQs(): FAQ[] {
    return this.getCollection<FAQ>('helpdesk_faqs');
  }

  searchFAQs(query: string): FAQ[] {
    const faqs = this.getFAQs();
    const lowerQuery = query.toLowerCase();
    
    return faqs.filter(faq => 
      faq.question.toLowerCase().includes(lowerQuery) ||
      faq.answer.toLowerCase().includes(lowerQuery) ||
      faq.keywords.some(keyword => keyword.toLowerCase().includes(lowerQuery))
    );
  }

  updateFAQViews(id: string): boolean {
    const faqs = this.getFAQs();
    const faqIndex = faqs.findIndex(f => f.id === id);
    
    if (faqIndex !== -1) {
      faqs[faqIndex].viewCount++;
      return this.saveCollection('helpdesk_faqs', faqs);
    }
    return false;
  }

  /**
   * Ticket Operations
   */
  getTickets(): Ticket[] {
    return this.getCollection<Ticket>('helpdesk_tickets');
  }

  createTicket(ticket: Omit<Ticket, 'id' | 'createdAt' | 'updatedAt'>): string {
    const tickets = this.getTickets();
    const newTicket: Ticket = {
      ...ticket,
      id: `ticket_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    tickets.push(newTicket);
    this.saveCollection('helpdesk_tickets', tickets);
    return newTicket.id;
  }

  updateTicket(id: string, updates: Partial<Ticket>): boolean {
    const tickets = this.getTickets();
    const ticketIndex = tickets.findIndex(t => t.id === id);
    
    if (ticketIndex !== -1) {
      tickets[ticketIndex] = {
        ...tickets[ticketIndex],
        ...updates,
        updatedAt: new Date()
      };
      return this.saveCollection('helpdesk_tickets', tickets);
    }
    return false;
  }

  getTicketById(id: string): Ticket | null {
    const tickets = this.getTickets();
    return tickets.find(t => t.id === id) || null;
  }

  /**
   * Chat Session Operations
   */
  getChatSessions(): ChatSession[] {
    return this.getCollection<ChatSession>('helpdesk_sessions');
  }

  createChatSession(userId: string): string {
    const sessions = this.getChatSessions();
    const newSession: ChatSession = {
      id: `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      userId,
      messages: [],
      status: 'active',
      startedAt: new Date()
    };
    
    sessions.push(newSession);
    this.saveCollection('helpdesk_sessions', sessions);
    return newSession.id;
  }

  updateChatSession(id: string, updates: Partial<ChatSession>): boolean {
    const sessions = this.getChatSessions();
    const sessionIndex = sessions.findIndex(s => s.id === id);
    
    if (sessionIndex !== -1) {
      sessions[sessionIndex] = {
        ...sessions[sessionIndex],
        ...updates
      };
      return this.saveCollection('helpdesk_sessions', sessions);
    }
    return false;
  }

  addMessageToSession(sessionId: string, message: Message): boolean {
    const sessions = this.getChatSessions();
    const sessionIndex = sessions.findIndex(s => s.id === sessionId);
    
    if (sessionIndex !== -1) {
      sessions[sessionIndex].messages.push(message);
      return this.saveCollection('helpdesk_sessions', sessions);
    }
    return false;
  }

  /**
   * User Operations
   */
  getUsers(): User[] {
    return this.getCollection<User>('helpdesk_users');
  }

  getUserById(id: string): User | null {
    const users = this.getUsers();
    return users.find(u => u.id === id) || null;
  }
}