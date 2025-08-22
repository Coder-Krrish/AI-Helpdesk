/**
 * Main Application Component - Root component with navigation and routing
 * Integrates all major components and provides global state management
 */

import React, { useState } from 'react';
import { 
  MessageSquare, 
  HelpCircle, 
  Ticket, 
  BarChart3, 
  Menu, 
  X,
  Bot,
  Users,
  Settings
} from 'lucide-react';
import { ChatBot } from './components/ChatBot/ChatBot';
import { FAQSection } from './components/FAQ/FAQSection';
import { TicketManager } from './components/Tickets/TicketManager';
import { Dashboard } from './components/Dashboard/Dashboard';

type ActiveTab = 'dashboard' | 'chat' | 'faq' | 'tickets';

function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifications, setNotifications] = useState<string[]>([]);

  /**
   * Handle chat escalation
   */
  const handleEscalation = (sessionId: string) => {
    setNotifications(prev => [...prev, `Chat session ${sessionId.slice(-8)} escalated to human agent`]);
    setTimeout(() => {
      setNotifications(prev => prev.slice(1));
    }, 5000);
  };

  /**
   * Handle ticket creation
   */
  const handleTicketCreation = (ticketId: string) => {
    setNotifications(prev => [...prev, `Support ticket #${ticketId.slice(-8)} created successfully`]);
    setTimeout(() => {
      setNotifications(prev => prev.slice(1));
    }, 5000);
  };

  /**
   * Navigation items
   */
  const navigationItems = [
    {
      id: 'dashboard' as ActiveTab,
      name: 'Dashboard',
      icon: BarChart3,
      description: 'Overview and analytics'
    },
    {
      id: 'chat' as ActiveTab,
      name: 'AI Assistant',
      icon: MessageSquare,
      description: 'Chat with AI support'
    },
    {
      id: 'faq' as ActiveTab,
      name: 'FAQ',
      icon: HelpCircle,
      description: 'Frequently asked questions'
    },
    {
      id: 'tickets' as ActiveTab,
      name: 'Support Tickets',
      icon: Ticket,
      description: 'Manage support tickets'
    }
  ];

  /**
   * Render active component
   */
  const renderActiveComponent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard />;
      case 'chat':
        return (
          <div className="p-6">
            <div className="max-w-4xl mx-auto h-96">
              <ChatBot onEscalate={handleEscalation} onCreateTicket={handleTicketCreation} />
            </div>
          </div>
        );
      case 'faq':
        return (
          <div className="p-6">
            <div className="max-w-4xl mx-auto">
              <FAQSection />
            </div>
          </div>
        );
      case 'tickets':
        return (
          <div className="p-6">
            <TicketManager />
          </div>
        );
      default:
        return <Dashboard />;
    }
  };

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={`
        fixed inset-y-0 left-0 z-50 w-64 bg-white shadow-lg transform transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:inset-0
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        {/* Logo */}
        <div className="flex items-center justify-between h-16 px-6 bg-gradient-to-r from-blue-600 to-purple-700">
          <div className="flex items-center space-x-3">
            <Bot className="text-white" size={32} />
            <div>
              <h1 className="text-white font-bold text-lg">AI Helpdesk</h1>
              <p className="text-blue-200 text-xs">Smart Support System</p>
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-white hover:bg-white/20 p-1 rounded"
          >
            <X size={20} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="mt-6 px-3">
          <div className="space-y-2">
            {navigationItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`
                    w-full flex items-center px-3 py-3 text-left rounded-lg transition-all duration-200 group
                    ${activeTab === item.id
                      ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-lg'
                      : 'text-gray-700 hover:bg-gray-100'
                    }
                  `}
                >
                  <Icon size={20} className={`mr-3 ${
                    activeTab === item.id ? 'text-white' : 'text-gray-400 group-hover:text-gray-600'
                  }`} />
                  <div>
                    <div className="font-medium">{item.name}</div>
                    <div className={`text-xs ${
                      activeTab === item.id ? 'text-blue-100' : 'text-gray-500'
                    }`}>
                      {item.description}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </nav>

        {/* User Info */}
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-200">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
              <Users className="text-white" size={20} />
            </div>
            <div>
              <div className="font-medium text-gray-900">Support Agent</div>
              <div className="text-sm text-gray-500">Online</div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="bg-white shadow-sm border-b border-gray-200 h-16 flex items-center justify-between px-6">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
            >
              <Menu size={20} />
            </button>
            
            <div>
              <h2 className="text-xl font-semibold text-gray-900">
                {navigationItems.find(item => item.id === activeTab)?.name}
              </h2>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            {/* Notifications */}
            {notifications.length > 0 && (
              <div className="hidden sm:block">
                {notifications.slice(-1).map((notification, index) => (
                  <div
                    key={index}
                    className="bg-green-50 border border-green-200 text-green-800 px-4 py-2 rounded-lg text-sm animate-in slide-in-from-right-full duration-300"
                  >
                    {notification}
                  </div>
                ))}
              </div>
            )}
            
            <button className="p-2 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors">
              <Settings size={20} />
            </button>
          </div>
        </header>

        {/* Content Area */}
        <main className="flex-1 overflow-auto bg-gray-50">
          {renderActiveComponent()}
        </main>
      </div>

      {/* Mobile Notifications */}
      {notifications.length > 0 && (
        <div className="fixed top-4 left-4 right-4 z-50 sm:hidden">
          {notifications.slice(-1).map((notification, index) => (
            <div
              key={index}
              className="bg-green-50 border border-green-200 text-green-800 px-4 py-3 rounded-lg text-sm shadow-lg animate-in slide-in-from-top-full duration-300"
            >
              {notification}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default App;