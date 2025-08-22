/**
 * ChatBot Component - Main chat interface with AI integration
 * Features real-time messaging, typing indicators, and agent escalation
 */

import React, { useState, useEffect, useRef } from 'react';
import { Send, Bot, User, AlertCircle, Clock } from 'lucide-react';
import { Message, ChatSession } from '../../types';
import { AIService } from '../../services/AIService';
import { DatabaseService } from '../../services/DatabaseService';
import { TicketService } from '../../services/TicketService';

interface ChatBotProps {
  onEscalate?: (sessionId: string) => void;
  onCreateTicket?: (ticketId: string) => void;
}

export const ChatBot: React.FC<ChatBotProps> = ({ onEscalate, onCreateTicket }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string>('');
  const [isEscalated, setIsEscalated] = useState(false);
  const [showCreateTicket, setShowCreateTicket] = useState(false);
  const [error, setError] = useState<string>('');
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  
  const ai = AIService.getInstance();
  const db = DatabaseService.getInstance();
  const ticketService = TicketService.getInstance();

  useEffect(() => {
    initializeChat();
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  /**
   * Initialize chat session
   */
  const initializeChat = () => {
    try {
      const newSessionId = db.createChatSession('user_1'); // Using default user
      setSessionId(newSessionId);
      
      // Add welcome message
      const welcomeMessage: Message = {
        id: `msg_${Date.now()}`,
        content: "Hello! I'm your AI assistant. I'm here to help you with any questions or issues you might have. How can I assist you today?",
        sender: 'bot',
        timestamp: new Date(),
        type: 'text'
      };
      
      setMessages([welcomeMessage]);
      db.addMessageToSession(newSessionId, welcomeMessage);
    } catch (error) {
      console.error('Error initializing chat:', error);
      setError('Failed to initialize chat. Please refresh the page.');
    }
  };

  /**
   * Scroll to bottom of messages
   */
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  /**
   * Validate user input
   */
  const validateInput = (message: string): boolean => {
    if (!message.trim()) {
      setError('Please enter a message');
      return false;
    }
    
    if (message.length > 1000) {
      setError('Message is too long. Please keep it under 1000 characters.');
      return false;
    }
    
    setError('');
    return true;
  };

  /**
   * Send message and get AI response
   */
  const sendMessage = async () => {
    if (!validateInput(inputMessage) || isLoading) return;

    const userMessage: Message = {
      id: `msg_${Date.now()}`,
      content: inputMessage.trim(),
      sender: 'user',
      timestamp: new Date(),
      type: 'text'
    };

    try {
      setIsLoading(true);
      setIsTyping(true);
      
      // Add user message
      const newMessages = [...messages, userMessage];
      setMessages(newMessages);
      db.addMessageToSession(sessionId, userMessage);
      setInputMessage('');

      // Get AI response
      const aiResponse = await ai.processMessage(userMessage.content, newMessages);
      
      setIsTyping(false);
      
      // Add AI response
      const botMessage: Message = {
        id: `msg_${Date.now() + 1}`,
        content: aiResponse.response,
        sender: 'bot',
        timestamp: new Date(),
        type: aiResponse.shouldEscalate ? 'escalation' : 'text'
      };

      const updatedMessages = [...newMessages, botMessage];
      setMessages(updatedMessages);
      db.addMessageToSession(sessionId, botMessage);

      // Handle escalation
      if (aiResponse.shouldEscalate && !isEscalated) {
        setIsEscalated(true);
        setShowCreateTicket(true);
        onEscalate?.(sessionId);
      }

    } catch (error) {
      console.error('Error sending message:', error);
      setError('Failed to send message. Please try again.');
      
      // Add error message
      const errorMessage: Message = {
        id: `msg_${Date.now()}`,
        content: "I apologize, but I'm experiencing technical difficulties. Please try again or create a support ticket.",
        sender: 'bot',
        timestamp: new Date(),
        type: 'system'
      };
      
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
      setIsTyping(false);
    }
  };

  /**
   * Create support ticket from conversation
   */
  const createTicket = async () => {
    try {
      const ticketId = await ticketService.createTicketFromChat('user_1', messages);
      onCreateTicket?.(ticketId);
      setShowCreateTicket(false);
      
      // Add confirmation message
      const confirmMessage: Message = {
        id: `msg_${Date.now()}`,
        content: `I've created support ticket #${ticketId.slice(-8)} for you. A human agent will review your case and get back to you soon.`,
        sender: 'bot',
        timestamp: new Date(),
        type: 'system'
      };
      
      setMessages(prev => [...prev, confirmMessage]);
      db.addMessageToSession(sessionId, confirmMessage);
    } catch (error) {
      console.error('Error creating ticket:', error);
      setError('Failed to create support ticket. Please try again.');
    }
  };

  /**
   * Handle key press events
   */
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  /**
   * Get message styling based on type
   */
  const getMessageStyle = (message: Message) => {
    const baseStyle = "max-w-xs lg:max-w-md px-4 py-2 rounded-2xl break-words";
    
    switch (message.sender) {
      case 'user':
        return `${baseStyle} bg-blue-500 text-white ml-auto`;
      case 'bot':
        if (message.type === 'escalation') {
          return `${baseStyle} bg-yellow-100 text-yellow-800 border border-yellow-300`;
        }
        return `${baseStyle} bg-gray-100 text-gray-800`;
      case 'agent':
        return `${baseStyle} bg-green-100 text-green-800 border border-green-300`;
      default:
        return `${baseStyle} bg-gray-100 text-gray-600 italic`;
    }
  };

  return (
    <div className="flex flex-col h-full bg-white rounded-lg shadow-lg overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-500 to-purple-600 text-white p-4 flex items-center space-x-3">
        <Bot size={24} />
        <div>
          <h3 className="font-semibold">AI Support Assistant</h3>
          <p className="text-sm opacity-90">
            {isEscalated ? 'Escalated to human agent' : 'Online and ready to help'}
          </p>
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-2 flex items-center space-x-2">
          <AlertCircle size={16} />
          <span className="text-sm">{error}</span>
        </div>
      )}

      {/* Create Ticket Prompt */}
      {showCreateTicket && (
        <div className="bg-blue-50 border border-blue-200 p-4 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <AlertCircle size={16} className="text-blue-600" />
            <span className="text-sm text-blue-800">
              Would you like to create a support ticket for human assistance?
            </span>
          </div>
          <div className="flex space-x-2">
            <button
              onClick={createTicket}
              className="px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition-colors"
            >
              Create Ticket
            </button>
            <button
              onClick={() => setShowCreateTicket(false)}
              className="px-3 py-1 bg-gray-300 text-gray-700 text-sm rounded hover:bg-gray-400 transition-colors"
            >
              Not Now
            </button>
          </div>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((message) => (
          <div key={message.id} className="flex items-end space-x-2">
            {message.sender !== 'user' && (
              <div className="flex-shrink-0">
                {message.sender === 'bot' ? (
                  <Bot size={20} className="text-blue-500" />
                ) : (
                  <User size={20} className="text-green-500" />
                )}
              </div>
            )}
            <div className="flex flex-col space-y-1 w-full">
              <div className={getMessageStyle(message)}>
                {message.content}
              </div>
              <div className={`text-xs text-gray-500 ${message.sender === 'user' ? 'text-right' : 'text-left'}`}>
                {message.timestamp.toLocaleTimeString([], { 
                  hour: '2-digit', 
                  minute: '2-digit' 
                })}
              </div>
            </div>
          </div>
        ))}

        {/* Typing Indicator */}
        {isTyping && (
          <div className="flex items-center space-x-2">
            <Bot size={20} className="text-blue-500" />
            <div className="bg-gray-100 rounded-2xl px-4 py-2 flex space-x-1">
              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 border-t border-gray-200">
        <div className="flex space-x-2">
          <input
            ref={inputRef}
            type="text"
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Type your message..."
            className="flex-1 px-4 py-2 border border-gray-300 rounded-full focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            disabled={isLoading}
            maxLength={1000}
          />
          <button
            onClick={sendMessage}
            disabled={isLoading || !inputMessage.trim()}
            className="px-4 py-2 bg-blue-500 text-white rounded-full hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center space-x-1"
          >
            {isLoading ? (
              <Clock size={18} className="animate-spin" />
            ) : (
              <Send size={18} />
            )}
          </button>
        </div>
        <div className="text-xs text-gray-500 mt-1 text-right">
          {inputMessage.length}/1000 characters
        </div>
      </div>
    </div>
  );
};