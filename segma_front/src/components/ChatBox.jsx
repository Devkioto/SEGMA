import React, { useState } from 'react';
import api from '../services/api';

const ChatBox = () => {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!question.trim()) {
      setError('Please enter a question');
      return;
    }

    setLoading(true);
    setError('');
    setAnswer('');

    try {
      const response = await api.post('/api/ask', { question });
      
      // If the response contains HTML (watch details)
      if (response.data.is_watch) {
        setAnswer(response.data.answer);
      } else {
        // For regular text responses
        setAnswer(`<div class="prose max-w-none p-4 bg-white rounded-lg shadow-sm">${response.data.answer}</div>`);
      }
    } catch (err) {
      setError(err.response?.data?.error || 
              err.response?.data?.message || 
              err.message || 
              'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto p-4 max-w-4xl">
      <form onSubmit={handleSubmit} className="mb-6">
        <div className="flex flex-col space-y-3">
          <textarea
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask about any watch..."
            className="p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
            rows={4}
            disabled={loading}
          />
          <button
            type="submit"
            disabled={loading}
            className="bg-blue-600 hover:bg-blue-700 text-white py-3 px-6 rounded-lg font-medium disabled:bg-blue-400 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? (
              <span className="flex items-center justify-center">
                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Processing...
              </span>
            ) : 'Ask About Watches'}
          </button>
        </div>
      </form>

      {error && (
        <div className="p-4 mb-6 text-red-700 bg-red-100 rounded-lg border border-red-200">
          {error}
        </div>
      )}

      {answer && (
        <div className="mb-6 transition-all duration-300">
          <div 
            className="watch-response" 
            dangerouslySetInnerHTML={{ __html: answer }}
          />
        </div>
      )}
    </div>
  );
};

export default ChatBox;