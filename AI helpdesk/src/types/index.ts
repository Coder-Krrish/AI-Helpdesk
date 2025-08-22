/**
 * Type definitions for the AI Chatbot Integrated Helpdesk System
 * Defines interfaces for tickets, messages, FAQs, and system entities
 */

export interface Message {
  id: string;
  content: string;
  sender: 'user' | 'bot' | 'agent';
  timestamp: Date;
  type?: 'text' | 'system' | 'escalation';
}

export interface Ticket {
  id: string;
  title: string;
  description: string;
  status: 'open' | 'in-progress' | 'resolved' | 'closed';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  category: string;
  userId: string;
  assignedAgent?: string;
  createdAt: Date;
  updatedAt: Date;
  messages: Message[];
  sentiment?: 'positive' | 'neutral' | 'negative';
  satisfaction?: number; // 1-5 rating
}

export interface FAQ {
  id: string;
  question: string;
  answer: string;
  category: string;
  keywords: string[];
  viewCount: number;
  helpfulCount: number;
  createdAt: Date;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'agent' | 'admin';
}

export interface ChatSession {
  id: string;
  userId: string;
  messages: Message[];
  status: 'active' | 'escalated' | 'resolved';
  startedAt: Date;
  escalatedAt?: Date;
  assignedAgent?: string;
}

export interface SentimentAnalysis {
  score: number; // -1 to 1
  magnitude: number; // 0 to 1
  label: 'positive' | 'neutral' | 'negative';
}