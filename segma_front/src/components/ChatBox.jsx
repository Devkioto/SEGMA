import React, { useState, useEffect, useRef } from 'react';
import api from '../services/api';

const ChatBox = () => {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  
  // Drag scroll state
  const [isDragging, setIsDragging] = useState(false);
  const [startY, setStartY] = useState(0);
  const [scrollTop, setScrollTop] = useState(0);
  
  const messagesEndRef = useRef(null);
  const messagesContainerRef = useRef(null);

  // Auto-scroll to bottom when new answer arrives
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [answer]);

  // Handle mouse down for drag scroll
  const handleMouseDown = (e) => {
    setIsDragging(true);
    setStartY(e.clientY);
    setScrollTop(messagesContainerRef.current.scrollTop);
    messagesContainerRef.current.style.cursor = 'grabbing';
    messagesContainerRef.current.classList.add('no-select');
  };

  // Handle mouse up to stop drag scroll
  const handleMouseUp = () => {
    if (isDragging) {
      setIsDragging(false);
      messagesContainerRef.current.style.cursor = 'grab';
      messagesContainerRef.current.classList.remove('no-select');
    }
  };

  // Handle mouse leave to stop drag scroll if mouse leaves while dragging
  const handleMouseLeave = () => {
    if (isDragging) {
      setIsDragging(false);
      messagesContainerRef.current.style.cursor = 'grab';
      messagesContainerRef.current.classList.remove('no-select');
    }
  };

  // Handle mouse move for drag scrolling
  const handleMouseMove = (e) => {
    if (!isDragging) return;
    e.preventDefault();
    
    const y = e.clientY;
    const walk = (y - startY) * 2; // Adjust scroll speed
    messagesContainerRef.current.scrollTop = scrollTop - walk;
  };

  // Handle wheel events normally
  const handleWheel = (e) => {
    const container = messagesContainerRef.current;
    const isScrollingDown = e.deltaY > 0;
    const isAtBottom = container.scrollHeight - container.scrollTop === container.clientHeight;

    if ((!isScrollingDown && container.scrollTop === 0) || 
        (isScrollingDown && !isAtBottom)) {
      e.stopPropagation();
    }
  };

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
      
      if (response.data.is_watch) {
        setAnswer(response.data.answer);
      } else {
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

  const toggleChat = () => {
    setIsOpen(!isOpen);
  };

  return (
    <>
      <style jsx>{`
        .no-select {
          -webkit-user-select: none;
          -moz-user-select: none;
          -ms-user-select: none;
          user-select: none;
        }
        .chat-messages {
          cursor: grab;
        }
        .chat-messages.grabbing {
          cursor: grabbing;
        }
      `}</style>

      {/* Chat toggle button */}
      <button
        onClick={toggleChat}
        className="fixed bottom-6 right-6 bg-[#fbfafa]  w-16 h-16 text-white p-4 rounded-full shadow-lg z-50 transition-all duration-300 hover:scale-110"
      >
        <svg width="32" height="36" viewBox="0 0 32 36" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M32 27.0736V9.06376L15.8698 0V14.4392L19.3363 12.5951V5.66975L28.8341 10.9864V25.1313L19.3363 30.3302V34.0816L32 27.0736Z" fill="#C40D2E"/>
          <path d="M0 9.06376V27.0736L15.8698 36V22.0708L12.5636 23.9738V30.3302L3.40639 25.1313V10.9864L12.5636 5.66975V1.88828L0 9.06376Z" fill="#C40D2E"/>
        </svg>

      </button>

      {/* Chat popup */}
      {isOpen && (
        <div className="fixed bottom-20 right-6 w-96 max-w-full bg-white rounded-lg shadow-xl z-50 border border-gray-200 flex flex-col"
          style={{ height: '70vh', maxHeight: '600px' }}>
          
          {/* Header */}
          <div className="bg-[#c40d2e] text-white p-3 flex justify-between items-center">
            <h3 className="font-medium">Watch Assistant</h3>
            <button 
              onClick={toggleChat}
              className="text-white hover:text-gray-200 focus:outline-none"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </button>
          </div>
          
          {/* Scrollable area with drag and wheel handlers */}
          <div 
            ref={messagesContainerRef}
            onMouseDown={handleMouseDown}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseLeave}
            onMouseMove={handleMouseMove}
            onWheel={handleWheel}
            className={`flex-1 overflow-y-auto p-4 chat-messages ${isDragging ? 'grabbing' : ''}`}
          >
            {answer && (
              <div className="mb-4">
                <div 
                  className="watch-response" 
                  dangerouslySetInnerHTML={{ __html: answer }}
                />
              </div>
            )}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-gray-100 text-gray-800 rounded-lg px-4 py-2">
                  <div className="flex items-center">
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-gray-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Thinking...
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
          
          {/* Input area */}
          <div className="p-4 border-t border-gray-200">
            <form onSubmit={handleSubmit}>
              <div className="flex flex-col space-y-3">
                <textarea
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Ask about any watch..."
                  className="p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#c40d2e] focus:border-transparent transition-all"
                  rows={3}
                  disabled={loading}
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="bg-[#c40d2e]  text-white py-2 px-4 rounded-lg font-medium disabled:bg-[#c40d2e] disabled:cursor-not-allowed transition-colors"
                >
                  {loading ? (
                    <span className="flex items-center bg-[#c40d2e]   justify-center">
                      <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Processing...
                    </span>
                  ) : 'Ask Question'}
                </button>
              </div>
            </form>
            
            {error && (
              <div className="mt-3 p-2 text-red-700 bg-red-100 rounded-lg border border-red-200 text-sm">
                {error}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};

export default ChatBox;