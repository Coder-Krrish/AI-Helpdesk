/**
 * FAQ Section Component - Interactive FAQ display with search and analytics
 * Features categorized FAQs, search functionality, and helpfulness tracking
 */

import React, { useState, useEffect } from 'react';
import { Search, ChevronDown, ChevronUp, ThumbsUp, ThumbsDown, HelpCircle, Eye } from 'lucide-react';
import { FAQ } from '../../types';
import { DatabaseService } from '../../services/DatabaseService';

export const FAQSection: React.FC = () => {
  const [faqs, setFaqs] = useState<FAQ[]>([]);
  const [filteredFaqs, setFilteredFaqs] = useState<FAQ[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [expandedFaq, setExpandedFaq] = useState<string | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');

  const db = DatabaseService.getInstance();

  useEffect(() => {
    loadFAQs();
  }, []);

  useEffect(() => {
    filterFAQs();
  }, [faqs, searchQuery, selectedCategory]);

  /**
   * Load FAQs from database
   */
  const loadFAQs = () => {
    try {
      setLoading(true);
      const faqData = db.getFAQs();
      setFaqs(faqData);
      
      // Extract unique categories
      const uniqueCategories = ['All', ...new Set(faqData.map(faq => faq.category))];
      setCategories(uniqueCategories);
      
      setError('');
    } catch (error) {
      console.error('Error loading FAQs:', error);
      setError('Failed to load FAQs. Please refresh the page.');
    } finally {
      setLoading(false);
    }
  };

  /**
   * Filter FAQs based on search query and category
   */
  const filterFAQs = () => {
    let filtered = faqs;

    // Filter by category
    if (selectedCategory !== 'All') {
      filtered = filtered.filter(faq => faq.category === selectedCategory);
    }

    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(faq =>
        faq.question.toLowerCase().includes(query) ||
        faq.answer.toLowerCase().includes(query) ||
        faq.keywords.some(keyword => keyword.toLowerCase().includes(query))
      );
    }

    // Sort by relevance and view count
    filtered.sort((a, b) => {
      if (searchQuery.trim()) {
        // Sort by keyword relevance when searching
        const aRelevance = a.keywords.filter(k => 
          k.toLowerCase().includes(searchQuery.toLowerCase())
        ).length;
        const bRelevance = b.keywords.filter(k => 
          k.toLowerCase().includes(searchQuery.toLowerCase())
        ).length;
        
        if (aRelevance !== bRelevance) {
          return bRelevance - aRelevance;
        }
      }
      
      // Sort by view count
      return b.viewCount - a.viewCount;
    });

    setFilteredFaqs(filtered);
  };

  /**
   * Handle FAQ expansion and view tracking
   */
  const toggleFaq = (faqId: string) => {
    if (expandedFaq === faqId) {
      setExpandedFaq(null);
    } else {
      setExpandedFaq(faqId);
      // Track view
      db.updateFAQViews(faqId);
      // Update local state
      setFaqs(prev => prev.map(faq => 
        faq.id === faqId ? { ...faq, viewCount: faq.viewCount + 1 } : faq
      ));
    }
  };

  /**
   * Handle helpful/not helpful voting
   */
  const handleVote = (faqId: string, isHelpful: boolean) => {
    // Note: In a real app, this would send to backend
    // For demo, we'll just update local state
    setFaqs(prev => prev.map(faq => 
      faq.id === faqId 
        ? { ...faq, helpfulCount: isHelpful ? faq.helpfulCount + 1 : Math.max(0, faq.helpfulCount - 1) }
        : faq
    ));
  };

  /**
   * Get FAQ category color
   */
  const getCategoryColor = (category: string): string => {
    const colors: Record<string, string> = {
      'Account': 'bg-blue-100 text-blue-800',
      'General': 'bg-green-100 text-green-800',
      'Technical': 'bg-red-100 text-red-800',
      'Billing': 'bg-yellow-100 text-yellow-800',
    };
    return colors[category] || 'bg-gray-100 text-gray-800';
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
    <div className="bg-white rounded-lg shadow-lg overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-500 to-purple-600 text-white p-6">
        <div className="flex items-center space-x-3 mb-4">
          <HelpCircle size={28} />
          <h2 className="text-2xl font-bold">Frequently Asked Questions</h2>
        </div>
        <p className="opacity-90">
          Find quick answers to common questions. Can't find what you're looking for? Try our AI assistant!
        </p>
      </div>

      {/* Search and Filters */}
      <div className="p-6 border-b border-gray-200">
        <div className="flex flex-col sm:flex-row gap-4">
          {/* Search Bar */}
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search FAQs..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Category Filter */}
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            {categories.map(category => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>

        {/* Results Count */}
        <div className="mt-4 text-sm text-gray-600">
          Showing {filteredFaqs.length} of {faqs.length} FAQs
          {searchQuery && ` for "${searchQuery}"`}
          {selectedCategory !== 'All' && ` in ${selectedCategory}`}
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="p-4 bg-red-50 border-l-4 border-red-500 text-red-800">
          {error}
        </div>
      )}

      {/* FAQ List */}
      <div className="max-h-96 overflow-y-auto">
        {filteredFaqs.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            <HelpCircle size={48} className="mx-auto mb-4 opacity-50" />
            <h3 className="text-lg font-medium mb-2">No FAQs found</h3>
            <p>
              {searchQuery 
                ? `No FAQs match your search for "${searchQuery}"`
                : 'No FAQs available in this category'
              }
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {filteredFaqs.map((faq, index) => (
              <div key={faq.id} className="p-6 hover:bg-gray-50 transition-colors">
                {/* FAQ Header */}
                <div
                  className="flex items-center justify-between cursor-pointer"
                  onClick={() => toggleFaq(faq.id)}
                >
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="font-medium text-gray-900 hover:text-blue-600 transition-colors">
                        {faq.question}
                      </h3>
                      <span className={`px-2 py-1 text-xs rounded-full ${getCategoryColor(faq.category)}`}>
                        {faq.category}
                      </span>
                    </div>
                    
                    {/* Stats */}
                    <div className="flex items-center space-x-4 text-sm text-gray-500">
                      <div className="flex items-center space-x-1">
                        <Eye size={14} />
                        <span>{faq.viewCount} views</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <ThumbsUp size={14} />
                        <span>{faq.helpfulCount} helpful</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="ml-4">
                    {expandedFaq === faq.id ? (
                      <ChevronUp className="text-gray-400" size={20} />
                    ) : (
                      <ChevronDown className="text-gray-400" size={20} />
                    )}
                  </div>
                </div>

                {/* FAQ Content */}
                {expandedFaq === faq.id && (
                  <div className="mt-4 animate-in slide-in-from-top-2 duration-200">
                    <div className="prose max-w-none">
                      <p className="text-gray-700 leading-relaxed">
                        {faq.answer}
                      </p>
                    </div>

                    {/* Keywords */}
                    {faq.keywords.length > 0 && (
                      <div className="mt-4">
                        <p className="text-sm text-gray-500 mb-2">Related topics:</p>
                        <div className="flex flex-wrap gap-2">
                          {faq.keywords.map((keyword, keywordIndex) => (
                            <span
                              key={keywordIndex}
                              className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded"
                            >
                              {keyword}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Voting */}
                    <div className="mt-6 pt-4 border-t border-gray-200">
                      <p className="text-sm text-gray-600 mb-3">Was this helpful?</p>
                      <div className="flex items-center space-x-4">
                        <button
                          onClick={() => handleVote(faq.id, true)}
                          className="flex items-center space-x-1 px-3 py-1 text-sm text-green-600 hover:bg-green-50 rounded transition-colors"
                        >
                          <ThumbsUp size={16} />
                          <span>Yes</span>
                        </button>
                        <button
                          onClick={() => handleVote(faq.id, false)}
                          className="flex items-center space-x-1 px-3 py-1 text-sm text-red-600 hover:bg-red-50 rounded transition-colors"
                        >
                          <ThumbsDown size={16} />
                          <span>No</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};