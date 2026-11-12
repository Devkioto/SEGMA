import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTimes, faHeart, faComment } from '@fortawesome/free-solid-svg-icons';
import { useSelector } from 'react-redux';
import { getImage } from '../utils/imgUtils';
import { addComment } from '../services/CommentsApi';
import { likePost } from '../services/postApi';
import "./PostDetails.css";

function PostDetails({ post, onClose }) {
  const [comments, setComments] = useState(post.comments);
  const [newComment, setNewComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [likes, setLikes] = useState(post.likes ?? 0);
  const [liked, setLiked] = useState(Boolean(post.is_liked_by_user));
  const [liking, setLiking] = useState(false);
  const [likeError, setLikeError] = useState('');
  const user = useSelector((state) => state.user?.user);

  const handleLike = async () => {
    if (!user || liking) return;
    setLiking(true);
    setLikeError('');
    try {
      const res = await likePost(post.id);
      const nextLiked = typeof res?.data?.liked === 'boolean' ? res.data.liked : !liked;
      const nextLikes = res?.data?.likes;
      setLiked(nextLiked);
      setLikes(typeof nextLikes === 'number' ? nextLikes : Math.max(0, likes + (nextLiked ? 1 : -1)));
    } catch (error) {
      console.error('Failed to toggle post like:', error);
      setLikeError(error.response?.data?.message || 'Failed to update like. Please try again.');
    } finally {
      setLiking(false);
    }
  };

  const handleAddComment = async () => {
    if (!newComment.trim()) return;
    
    setIsSubmitting(true);
    try {
      const response = await addComment(post.id, { comment: newComment });
      setComments([...comments, response.data]);
      setNewComment('');
    } catch (error) {
      console.error('Error adding comment:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const modalVariants = {
    hidden: { opacity: 0, y: 50 },
    visible: { 
      opacity: 1, 
      y: 0,
      transition: { duration: 0.3 }
    },
    exit: { 
      opacity: 0, 
      y: 50,
      transition: { duration: 0.2 }
    }
  };

  const overlayVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1 },
    exit: { opacity: 0 }
  };

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 bg-[#f5f5f5] bg-opacity-70 z-50 flex items-center justify-center p-4"
        variants={overlayVariants}
        initial="hidden"
        animate="visible"
        exit="exit"
        onClick={onClose}
      >
        <motion.div
          className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto"
          variants={modalVariants}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="sticky top-0 bg-white p-4 border-b flex justify-between items-center">
            <h2 className="text-xl font-bold">{post.title}</h2>
            <button 
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700"
            >
              <FontAwesomeIcon icon={faTimes} size="lg" />
            </button>
          </div>

          {/* Content */}
          <div className="p-6">
            {/* Owner Info */}
            <div className="flex items-center mb-4">
              <img 
                src={post.user?.avatar || post.user?.profile_img_url || post.user?.profile_img} 
                alt={post.user?.full_name || post.user?.first_name || "User"}
                className="w-12 h-12 rounded-full object-cover mr-3"
                referrerPolicy="no-referrer"
              />
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-medium">{post.user?.full_name || post.user?.first_name}</h3>
                  {post.user?.is_pro && (
                    <span className="bg-gradient-to-r from-yellow-400 to-yellow-600 text-white px-2 py-0.5 rounded-full text-xs font-bold uppercase tracking-wide">
                      ⭐ PRO
                    </span>
                  )}
                </div>
                <p className="text-gray-500 text-sm">Membre depuis {new Date(post.user.created_at).toLocaleDateString()}</p>
              </div>
            </div>

            {/* Watch Image */}
            <div className="mb-6">
              <img 
                src={post.watch_img_url} 
                alt={post.title}
                className="w-full h-auto rounded-lg object-contain max-h-[400px]"
              />
            </div>

            {/* Stats */}
            <div className="flex gap-6 mb-6">
              <button
                type="button"
                onClick={handleLike}
                disabled={!user || liking}
                aria-pressed={liked}
                title={!user ? 'Log in to like this post' : undefined}
                className="flex items-center text-gray-700 hover:opacity-80 disabled:opacity-50 border-0 bg-transparent cursor-pointer p-0"
              >
                <FontAwesomeIcon icon={faHeart} className={`mr-2 ${liked ? 'text-red-500' : 'text-gray-400'}`} />
                <span>{likes} J'aime</span>
              </button>
              {likeError && <p role="alert" className="text-sm text-red-600">{likeError}</p>}
              <div className="flex items-center text-gray-700">
                <FontAwesomeIcon icon={faComment} className="text-blue-500 mr-2" />
                <span>{comments.length} Commentaires</span>
              </div>
            </div>

            {/* Comments Section */}
            <div className="border-t pt-4">
              <h3 className="font-medium mb-4">Commentaires</h3>
              {comments.length > 0 ? (
                comments.map((comment) => (
                  <div key={comment.id} className="mb-4 last:mb-0">
                    <div className="flex items-start">
                      <img
                        src={comment.user?.avatar || comment.user?.profile_img_url || comment.user?.profile_img}
                        alt={comment.user?.full_name || comment.user?.first_name || "User"}
                        className="w-8 h-8 rounded-full object-cover mr-3"
                        referrerPolicy="no-referrer"
                      />
                      <div>
                        <h4 className="font-medium">{comment.user?.full_name || comment.user?.first_name}</h4>
                        <p className="text-gray-700">{comment.comment}</p>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-gray-500">Aucun commentaire pour le moment</p>
              )}

              {/* Add Comment */}
              <div className="mt-6">
                <textarea
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="Ajouter un commentaire..."
                  className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows={3}
                />
                <button 
                  onClick={handleAddComment}
                  disabled={isSubmitting || !newComment.trim()}
                  className={`mt-2 bg-[#C40D2E] text-white py-2 px-4 rounded-lg hover:bg-[#c40d2e] transition-colors ${
                    isSubmitting || !newComment.trim() ? 'opacity-50 cursor-not-allowed' : ''
                  }`}
                >
                  {isSubmitting ? 'Publication...' : 'Publier'}
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

export default PostDetails;