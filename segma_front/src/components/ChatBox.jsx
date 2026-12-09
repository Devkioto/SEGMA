import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../services/api';
import { useSelector } from 'react-redux';
import { showAuthGate } from '../utils/authGate';

const LIMIT_REGULAR = 3;
const LIMIT_PRO = 30;

function getDailyUsage(userId) {
  if (!userId) return { count: 0, date: '' };
  try {
    const stored = localStorage.getItem(`chatbot_usage_${userId}`);
    if (!stored) return { count: 0, date: new Date().toDateString() };
    const parsed = JSON.parse(stored);
    if (parsed.date !== new Date().toDateString()) return { count: 0, date: new Date().toDateString() };
    return parsed;
  } catch {
    return { count: 0, date: new Date().toDateString() };
  }
}

function incrementDailyUsage(userId) {
  if (!userId) return;
  const usage = getDailyUsage(userId);
  localStorage.setItem(`chatbot_usage_${userId}`, JSON.stringify({ count: usage.count + 1, date: usage.date }));
}

const ChatBox = () => {
  const authUser = useSelector((s) => s.user?.user);
  const dailyLimit = authUser?.is_pro ? LIMIT_PRO : LIMIT_REGULAR;
  const [usedCount, setUsedCount] = useState(() => getDailyUsage(authUser?.id).count);

  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [watchData, setWatchData] = useState(null);
  const [isWatchAnswer, setIsWatchAnswer] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [assistantReady, setAssistantReady] = useState(false);
  
  // Drag scroll state
  const [isDragging, setIsDragging] = useState(false);
  const [startY, setStartY] = useState(0);
  const [scrollTop, setScrollTop] = useState(0);
  
  const messagesEndRef = useRef(null);
  const messagesContainerRef = useRef(null);
  const chatPopupRef = useRef(null);
  const chatToggleRef = useRef(null);

  // Animation variants
  const chatVariants = {
    hidden: { 
      opacity: 0,
      y: 20,
      scale: 0.9
    },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        type: "spring",
        damping: 20,
        stiffness: 300
      }
    },
    exit: {
      opacity: 0,
      y: 20,
      scale: 0.9,
      transition: {
        duration: 0.2
      }
    }
  };

  const buttonVariants = {
    initial: { scale: 1 },
    hover: { 
      scale: 1.1,
      transition: { 
        type: "spring", 
        stiffness: 400, 
        damping: 10 
      }
    },
    tap: { scale: 0.95 }
  };

  const messageVariants = {
    hidden: { opacity: 0, y: 10 },
    visible: { 
      opacity: 1, 
      y: 0,
      transition: { duration: 0.3 }
    }
  };

  // Auto-scroll to bottom when new answer arrives
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [answer]);

  useEffect(() => {
    if (!isOpen) return undefined;

    let active = true;
    const checkAssistantStatus = async () => {
      try {
        const response = await api.get('/api/ask/status', { timeout: 5000 });
        if (active) {
          setAssistantReady(response.data.ready === true);
        }
      } catch {
        if (active) setAssistantReady(false);
      }
    };

    checkAssistantStatus();
    const intervalId = window.setInterval(checkAssistantStatus, 30000);

    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleOutsidePointerDown = (event) => {
      if (
        chatPopupRef.current?.contains(event.target) ||
        chatToggleRef.current?.contains(event.target)
      ) {
        return;
      }

      setIsOpen(false);
    };

    document.addEventListener('pointerdown', handleOutsidePointerDown);
    return () => {
      document.removeEventListener('pointerdown', handleOutsidePointerDown);
    };
  }, [isOpen]);

  // Handle mouse down for drag scroll
  const handleMouseDown = (e) => {
    setIsDragging(true);
    setStartY(e.clientY);
    setScrollTop(messagesContainerRef.current.scrollTop);
    messagesContainerRef.current.style.cursor = 'grabbing';
    messagesContainerRef.current.classList.add('watch-chat-no-select');
  };

  // Handle mouse up to stop drag scroll
  const handleMouseUp = () => {
    if (isDragging) {
      setIsDragging(false);
      messagesContainerRef.current.style.cursor = 'grab';
      messagesContainerRef.current.classList.remove('watch-chat-no-select');
    }
  };

  // Handle mouse leave to stop drag scroll if mouse leaves while dragging
  const handleMouseLeave = () => {
    if (isDragging) {
      setIsDragging(false);
      messagesContainerRef.current.style.cursor = 'grab';
      messagesContainerRef.current.classList.remove('watch-chat-no-select');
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
    const submittedQuestion = question.trim();
    if (!submittedQuestion) {
      setError('Please enter a question');
      return;
    }

    const currentUsage = getDailyUsage(authUser?.id);
    if (currentUsage.count >= dailyLimit) {
      setError(
        authUser?.is_pro
          ? `You've used all ${LIMIT_PRO} questions for today. Come back tomorrow.`
          : `You've reached your daily limit of ${LIMIT_REGULAR} questions. Upgrade to PRO for ${LIMIT_PRO} questions/day.`
      );
      return;
    }

    setQuestion('');
    setLoading(true);
    setError('');
    setAnswer('');
    setWatchData(null);
    setIsWatchAnswer(false);
    incrementDailyUsage(authUser?.id);
    setUsedCount((c) => c + 1);

    try {
      const response = await api.post('/api/ask', { question: submittedQuestion }, { timeout: 120000 });
      setIsWatchAnswer(Boolean(response.data.is_watch));
      setWatchData(response.data.watch_data || null);
      setAnswer(response.data.answer);
    } catch (err) {
      if (!err.response || err.response.status >= 500) {
        setAssistantReady(false);
      }
      const validationMessages = err.response?.data?.messages;
      const validationError = validationMessages
        ? Object.values(validationMessages).flat().find(Boolean)
        : null;

      setError(validationError ||
              err.response?.data?.error ||
              err.response?.data?.message || 
              err.message || 
              'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const toggleChat = () => {
    if (!authUser) {
      showAuthGate("Sign in to use the Watch Assistant.");
      return;
    }
    const opening = !isOpen;
    if (opening) setUsedCount(getDailyUsage(authUser?.id).count);
    setIsOpen(opening);
  };

  const handleQuestionKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      e.currentTarget.form?.requestSubmit();
    }
  };

  return (
    <>
      <style>{`
        .watch-chat-no-select {
          -webkit-user-select: none;
          -moz-user-select: none;
          -ms-user-select: none;
          user-select: none;
        }
        .watch-chat-messages {
          cursor: grab;
          scrollbar-width: none;
          -ms-overflow-style: none;
        }
        .watch-chat-messages::-webkit-scrollbar {
          display: none;
        }
        .watch-chat-messages.grabbing {
          cursor: grabbing;
        }
        .watch-chat-typing-indicator {
          display: flex;
          padding: 8px;
        }
        .watch-chat-typing-dot {
          width: 8px;
          height: 8px;
          margin: 0 2px;
          background-color: #6B7280;
          border-radius: 50%;
          opacity: 0.4;
        }
      `}</style>

      {/* Chat toggle button */}
      <motion.button
        ref={chatToggleRef}
        onClick={toggleChat}
        aria-label={isOpen ? "Close chat" : "Open chat"}
        className="fixed bottom-4 right-4 w-10 h-10 p-2.5 md:bottom-6 md:right-6 md:w-16 md:h-16 md:p-4 bg-[#fbfafa] text-white rounded-full shadow-lg z-50 flex items-center justify-center"
        variants={buttonVariants}
        initial="initial"
        whileHover="hover"
        whileTap="tap"
        animate={isOpen ? "tap" : "initial"}
      >
        <svg viewBox="0 0 32 36" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full" aria-hidden="true">
          <path d="M32 27.0736V9.06376L15.8698 0V14.4392L19.3363 12.5951V5.66975L28.8341 10.9864V25.1313L19.3363 30.3302V34.0816L32 27.0736Z" fill="#C40D2E"/>
          <path d="M0 9.06376V27.0736L15.8698 36V22.0708L12.5636 23.9738V30.3302L3.40639 25.1313V10.9864L12.5636 5.66975V1.88828L0 9.06376Z" fill="#C40D2E"/>
        </svg>
      </motion.button>

      {/* Chat popup */}
      <AnimatePresence>
        {isOpen && (
          <motion.div 
            ref={chatPopupRef}
            className="fixed bottom-16 right-4 md:bottom-20 md:right-6 w-[min(18rem,calc(100vw-2rem))] md:w-90 max-w-full h-[55vh] max-h-[420px] md:h-[70vh] md:max-h-[600px] bg-white rounded-lg shadow-xl z-50 border border-gray-200 flex flex-col"
            variants={chatVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
          >
            {/* Header */}
            <motion.div 
              className="bg-[#c40d2e] text-white px-3 py-2 md:p-3 flex justify-between items-center rounded-t-lg"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.1 }}
            >
              <div className="flex items-center gap-2">
                <h3 className="font-medium text-sm md:text-base">Watch Assistant</h3>
                <span
                  className={`h-2.5 w-2.5 rounded-full ${
                    assistantReady ? 'bg-green-400' : 'bg-gray-400'
                  }`}
                  role="status"
                  aria-label={assistantReady ? 'Assistant ready' : 'Assistant unavailable'}
                  title={assistantReady ? 'Assistant ready' : 'Assistant unavailable'}
                />
              </div>
              <div className="flex items-center gap-2">
                <span className={`text-[10px] md:text-xs font-semibold px-2 py-0.5 rounded-full ${
                  usedCount >= dailyLimit
                    ? 'bg-white/20 text-white/60'
                    : 'bg-white/20 text-white'
                }`}>
                  {Math.max(0, dailyLimit - usedCount)}/{dailyLimit}
                  {authUser?.is_pro && <span className="ml-1 text-yellow-300">★</span>}
                </span>
              </div>
              <motion.button 
                onClick={toggleChat}
                className="text-white hover:text-gray-200 focus:outline-none"
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 md:h-5 md:w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              </motion.button>
            </motion.div>
            
            {/* Scrollable area with drag and wheel handlers */}
            <motion.div 
              ref={messagesContainerRef}
              onMouseDown={handleMouseDown}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseLeave}
              onMouseMove={handleMouseMove}
              onWheel={handleWheel}
              data-lenis-prevent
              className={`flex-1 overflow-y-auto p-3 md:p-4 watch-chat-messages ${isDragging ? 'grabbing' : ''}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
            >
              <AnimatePresence>
                {answer && (
                  <motion.div 
                    className="mb-4"
                    variants={messageVariants}
                    initial="hidden"
                    animate="visible"
                    exit="hidden"
                  >
                    <div className="watch-response">
                      {isWatchAnswer && watchData ? (
                        <div className="bg-white rounded-xl shadow-sm overflow-hidden text-sm">
                          {watchData.main_img_url && (
                            <img
                              src={watchData.main_img_url}
                              alt={watchData.title}
                              className="w-full h-28 md:h-40 object-cover"
                            />
                          )}
                          <div className="p-3 md:p-4 space-y-1.5 md:space-y-2">
                            {watchData.brand && <p className="text-xs font-semibold tracking-widest text-[#C40D2E] uppercase">{watchData.brand}</p>}
                            <p className="font-bold text-gray-900 text-base leading-tight">{watchData.title}</p>
                            {watchData.sub_title && <p className="text-gray-500 text-xs">{watchData.sub_title}</p>}
                            {watchData.price != null && (
                              <p className="font-semibold text-gray-800">{Number(watchData.price).toLocaleString('en-US', { style: 'currency', currency: 'USD' })}</p>
                            )}
                            <div className="grid grid-cols-2 gap-x-4 gap-y-1 pt-1 text-xs text-gray-600">
                              {watchData.serial_number && <span><span className="text-gray-400">Ref </span>{watchData.serial_number}</span>}
                              {watchData.made_in && <span><span className="text-gray-400">Made in </span>{watchData.made_in}</span>}
                              {watchData.warranty && <span><span className="text-gray-400">Warranty </span>{watchData.warranty}</span>}
                              {watchData.color && <span><span className="text-gray-400">Color </span>{watchData.color}</span>}
                              {watchData.stock != null && <span><span className="text-gray-400">Stock </span>{watchData.stock}</span>}
                            </div>
                            {Array.isArray(watchData.case_materials) && watchData.case_materials.length > 0 && (
                              <p className="text-xs text-gray-500">Case: {watchData.case_materials.map(m => m.name || m).join(', ')}</p>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="prose max-w-none text-sm md:text-base p-3 md:p-4 bg-white rounded-lg shadow-sm whitespace-pre-wrap">
                          {answer}
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {loading && (
                <motion.div 
                  className="flex justify-start"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                >
                  <div className="bg-gray-100 text-gray-800 rounded-lg px-4 py-2">
                    <div className="flex items-center">
                      <div className="watch-chat-typing-indicator">
                        <motion.div 
                          className="watch-chat-typing-dot"
                          animate={{ 
                            y: [0, -5, 0],
                            opacity: [0.4, 1, 0.4]
                          }}
                          transition={{ 
                            repeat: Infinity,
                            duration: 1.2,
                            ease: "easeInOut",
                            times: [0, 0.5, 1]
                          }}
                        />
                        <motion.div 
                          className="watch-chat-typing-dot"
                          animate={{ 
                            y: [0, -5, 0],
                            opacity: [0.4, 1, 0.4]
                          }}
                          transition={{ 
                            repeat: Infinity,
                            duration: 1.2,
                            ease: "easeInOut",
                            times: [0, 0.5, 1],
                            delay: 0.2
                          }}
                        />
                        <motion.div 
                          className="watch-chat-typing-dot"
                          animate={{ 
                            y: [0, -5, 0],
                            opacity: [0.4, 1, 0.4]
                          }}
                          transition={{ 
                            repeat: Infinity,
                            duration: 1.2,
                            ease: "easeInOut",
                            times: [0, 0.5, 1],
                            delay: 0.4
                          }}
                        />
                      </div>
                      Thinking...
                    </div>
                  </div>
                </motion.div>
              )}
              <div ref={messagesEndRef} />
            </motion.div>
            
            {/* Input area */}
            <motion.div 
              className="p-3 md:p-4 border-t border-gray-200"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
            >
              <form onSubmit={handleSubmit}>
                <div className="flex flex-col space-y-2 md:space-y-3">
                  <motion.textarea
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    onKeyDown={handleQuestionKeyDown}
                    placeholder={usedCount >= dailyLimit ? "Daily limit reached" : "Ask about any watch..."}
                    className="p-2 text-sm h-16 resize-none md:p-3 md:text-base md:h-auto md:resize-y border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#c40d2e] focus:border-transparent transition-all disabled:bg-gray-50 disabled:text-gray-400"
                    rows={3}
                    disabled={loading || usedCount >= dailyLimit}
                    whileFocus={{ 
                      scale: 1.01,
                      boxShadow: "0 0 0 2px rgba(196, 13, 46, 0.2)"
                    }}
                  />
                  <motion.button
                    type="submit"
                    disabled={loading || usedCount >= dailyLimit}
                    className="bg-[#c40d2e] text-white py-1.5 px-3 text-sm md:py-2 md:px-4 md:text-base rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    {loading ? (
                      <span className="flex items-center bg-[#c40d2e] justify-center">
                        <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Processing...
                      </span>
                    ) : 'Ask Question'}
                  </motion.button>
                </div>
              </form>
              
              <AnimatePresence>
                {error && (
                  <motion.div 
                    className="mt-3 p-2 text-red-700 bg-red-100 rounded-lg border border-red-200 text-sm"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    {error}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default ChatBox;