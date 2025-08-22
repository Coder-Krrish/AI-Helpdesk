/**
 * AI Service - Simulates natural language processing and AI responses
 * Provides intelligent chatbot functionality with pattern matching and contextual responses
 */

import { Message, FAQ, SentimentAnalysis } from '../types';
import { DatabaseService } from './DatabaseService';

export class AIService {
  private static instance: AIService;
  private db: DatabaseService;
  
  // Knowledge base for pattern matching
  private patterns = {
    greeting: /^(hi|hello|hey|good morning|good afternoon|good evening)/i,
    password: /(password|reset|forgot|login)/i,
    account: /(account|profile|settings)/i,
    billing: /(bill|payment|charge|invoice|refund)/i,
    technical: /(error|bug|not working|broken|issue)/i,
    contact: /(contact|support|help|speak|agent)/i,
    hours: /(hours|time|when|available)/i,
    goodbye: /(bye|goodbye|thanks|thank you)/i
  };

  private constructor() {
    this.db = DatabaseService.getInstance();
  }

  public static getInstance(): AIService {
    if (!AIService.instance) {
      AIService.instance = new AIService();
    }
    return AIService.instance;
  }

  /**
   * Process user input and generate AI response
   */
  async processMessage(userMessage: string, context: Message[]): Promise<{
    response: string;
    shouldEscalate: boolean;
    suggestedFAQs: FAQ[];
    confidence: number;
  }> {
    try {
      // Simulate processing delay
      await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 2000));

      const lowerMessage = userMessage.toLowerCase();
      let response = '';
      let shouldEscalate = false;
      let confidence = 0.8;
      let suggestedFAQs: FAQ[] = [];

      // Check for escalation triggers
      const escalationTriggers = ['agent', 'human', 'speak to someone', 'not helpful', 'frustrated'];
      shouldEscalate = escalationTriggers.some(trigger => lowerMessage.includes(trigger));

      if (shouldEscalate) {
        response = "I understand you'd like to speak with a human agent. Let me connect you with one of our support specialists right away.";
        confidence = 0.95;
      } else {
        // Pattern matching for responses
        if (this.patterns.greeting.test(lowerMessage)) {
          response = "Hello! I'm your AI assistant here to help with any questions or issues you might have. How can I assist you today?";
          confidence = 0.9;
        } else if (this.patterns.password.test(lowerMessage)) {
          response = "I can help you with password issues! To reset your password, go to the login page and click 'Forgot Password'. You'll receive an email with reset instructions. Would you like me to create a support ticket for additional assistance?";
          suggestedFAQs = this.db.searchFAQs('password');
          confidence = 0.85;
        } else if (this.patterns.account.test(lowerMessage)) {
          response = "For account-related questions, I can help you with profile settings, security options, and general account management. What specific aspect of your account do you need help with?";
          confidence = 0.8;
        } else if (this.patterns.billing.test(lowerMessage)) {
          response = "I can assist with billing inquiries, payment issues, and refund requests. For detailed billing information, you may need to verify your identity with a human agent. Would you like me to connect you with billing support?";
          confidence = 0.7;
          shouldEscalate = true;
        } else if (this.patterns.technical.test(lowerMessage)) {
          response = "I'm sorry to hear you're experiencing technical difficulties. Can you provide more details about the issue? This will help me better assist you or create a detailed support ticket.";
          confidence = 0.75;
        } else if (this.patterns.contact.test(lowerMessage)) {
          response = "You can reach our support team through this chat, email us at support@helpdesk.com, or call 1-800-SUPPORT. Our business hours are Monday-Friday, 9 AM to 6 PM EST. How would you prefer to get help today?";
          suggestedFAQs = this.db.searchFAQs('contact');
          confidence = 0.9;
        } else if (this.patterns.hours.test(lowerMessage)) {
          response = "Our support team is available Monday through Friday, 9 AM to 6 PM EST. For critical issues, we provide 24/7 emergency support. Is this regarding an urgent matter?";
          confidence = 0.9;
        } else if (this.patterns.goodbye.test(lowerMessage)) {
          response = "You're welcome! I'm glad I could help. If you have any other questions in the future, don't hesitate to reach out. Have a great day!";
          confidence = 0.95;
        } else {
          // Search FAQs for relevant information
          suggestedFAQs = this.db.searchFAQs(userMessage);
          
          if (suggestedFAQs.length > 0) {
            response = `I found some relevant information that might help. Based on your question, you might be interested in: "${suggestedFAQs[0].question}". Would you like me to provide more details, or would you prefer to speak with a human agent?`;
            confidence = 0.6;
          } else {
            response = "I'm not entirely sure I understand your question. Could you provide more details, or would you like me to connect you with a human agent who can better assist you?";
            confidence = 0.3;
            shouldEscalate = true;
          }
        }
      }

      return {
        response,
        shouldEscalate,
        suggestedFAQs: suggestedFAQs.slice(0, 3), // Limit to 3 suggestions
        confidence
      };

    } catch (error) {
      console.error('Error processing message:', error);
      return {
        response: "I apologize, but I'm experiencing technical difficulties. Let me connect you with a human agent who can assist you.",
        shouldEscalate: true,
        suggestedFAQs: [],
        confidence: 0.1
      };
    }
  }

  /**
   * Analyze sentiment of user message
   */
  analyzeSentiment(message: string): SentimentAnalysis {
    const positiveWords = ['good', 'great', 'excellent', 'thank', 'helpful', 'love', 'amazing', 'perfect', 'solved'];
    const negativeWords = ['bad', 'terrible', 'awful', 'hate', 'frustrated', 'angry', 'useless', 'broken', 'horrible'];
    
    const words = message.toLowerCase().split(/\s+/);
    let score = 0;
    let wordCount = 0;

    words.forEach(word => {
      if (positiveWords.includes(word)) {
        score += 1;
        wordCount++;
      } else if (negativeWords.includes(word)) {
        score -= 1;
        wordCount++;
      }
    });

    const normalizedScore = wordCount > 0 ? score / wordCount : 0;
    const magnitude = Math.abs(normalizedScore);
    
    let label: 'positive' | 'neutral' | 'negative' = 'neutral';
    if (normalizedScore > 0.2) label = 'positive';
    else if (normalizedScore < -0.2) label = 'negative';

    return {
      score: normalizedScore,
      magnitude,
      label
    };
  }

  /**
   * Generate ticket summary from conversation
   */
  generateTicketSummary(messages: Message[]): {
    title: string;
    description: string;
    category: string;
    priority: 'low' | 'medium' | 'high' | 'urgent';
  } {
    const userMessages = messages.filter(m => m.sender === 'user');
    const firstMessage = userMessages[0]?.content || '';
    const allUserText = userMessages.map(m => m.content).join(' ');

    // Determine category based on keywords
    let category = 'General';
    if (this.patterns.password.test(allUserText)) category = 'Account';
    else if (this.patterns.billing.test(allUserText)) category = 'Billing';
    else if (this.patterns.technical.test(allUserText)) category = 'Technical';

    // Determine priority based on urgency indicators
    const urgencyWords = ['urgent', 'critical', 'emergency', 'asap', 'immediately'];
    const highPriorityWords = ['important', 'soon', 'quickly', 'frustrated'];
    
    let priority: 'low' | 'medium' | 'high' | 'urgent' = 'medium';
    
    if (urgencyWords.some(word => allUserText.toLowerCase().includes(word))) {
      priority = 'urgent';
    } else if (highPriorityWords.some(word => allUserText.toLowerCase().includes(word))) {
      priority = 'high';
    }

    return {
      title: firstMessage.substring(0, 50) + (firstMessage.length > 50 ? '...' : ''),
      description: allUserText,
      category,
      priority
    };
  }
}