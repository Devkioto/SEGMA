import React, { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faHeart, faComment } from "@fortawesome/free-regular-svg-icons";
import { faHeart as faHeartSolid, faEllipsisV, faTrash, faPencil } from "@fortawesome/free-solid-svg-icons";
import { motion, AnimatePresence } from "framer-motion";
import { useSelector } from "react-redux";
import { addComment, deleteComment, updateComment } from "../services/postApi";

const getCommentText = (comment) => comment.text ?? comment.comment ?? "";

const getCommenterName = (comment) =>
  comment.user?.name ||
  comment.user?.full_name ||
  [comment.user?.first_name, comment.user?.last_name].filter(Boolean).join(" ") ||
  "Anonymous";

const Galerie_Card = ({
  watchImg,
  ownerImg,
  title,
  ownerName,
  numLikes,
  isLikedByUser = false,
  numComments,
  isPro,
  postId,
  onLike,
  comments = [],
}) => {
  const [likes, setLikes] = useState(typeof numLikes === "number" ? numLikes : 0);
  const [liked, setLiked] = useState(Boolean(isLikedByUser));
  const [liking, setLiking] = useState(false);
  const [likeError, setLikeError] = useState("");
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [commentsList, setCommentsList] = useState(comments);
  const [submittingComment, setSubmittingComment] = useState(false);
  const [commentError, setCommentError] = useState("");
  const [openMenuId, setOpenMenuId] = useState(null);
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editingText, setEditingText] = useState("");
  const [deletingCommentId, setDeletingCommentId] = useState(null);
  
  // Get current user from Redux
  const user = useSelector((state) => state.user?.user);

  useEffect(() => {
    setLikes(typeof numLikes === "number" ? numLikes : 0);
    setLiked(Boolean(isLikedByUser));
  }, [isLikedByUser, numLikes, postId]);

  const handleLikeClick = async (e) => {
    e.stopPropagation();
    if (!user || !onLike || !postId || liking) return;
    setLiking(true);
    setLikeError("");
    try {
      const res = await onLike(postId);
      const nextLiked = typeof res?.data?.liked === "boolean" ? res.data.liked : !liked;
      const nextLikes = res?.data?.likes;
      setLiked(nextLiked);
      setLikes(typeof nextLikes === "number" ? nextLikes : Math.max(0, likes + (nextLiked ? 1 : -1)));
    } catch (error) {
      console.error("Failed to toggle post like:", error);
      setLikeError(error.response?.data?.message || "Failed to update like. Please try again.");
    } finally {
      setLiking(false);
    }
  };

  const handleSubmitComment = async () => {
    if (!commentText.trim()) {
      setCommentError("Comment cannot be empty");
      return;
    }
    
    if (!user) {
      setCommentError("Please log in to comment");
      return;
    }
    
    if (!postId) {
      setCommentError("Post ID not found");
      return;
    }

    if (submittingComment) return;

    setCommentError("");
    setSubmittingComment(true);
    
    try {
      console.log("Submitting comment for post:", postId);
      const response = await addComment(postId, commentText);
      console.log("Comment response:", response);
      
      // Add comment to list
      const newComment = {
        id: response.data?.id || Date.now(),
        text: commentText,
        user: {
          id: user.id,
          name: user.full_name || user.first_name || "Anonymous",
          avatar: user.avatar || user.profile_img_url || user.profile_img,
        },
        created_at: new Date().toISOString(),
      };
      
      console.log("Adding new comment:", newComment);
      setCommentsList([...commentsList, newComment]);
      setCommentText("");
      setCommentError("");
    } catch (error) {
      console.error("Failed to submit comment:", error);
      const errorMsg = error.response?.data?.message || error.message || "Failed to submit comment";
      setCommentError(errorMsg);
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmitComment();
    }
  };

  const handleDeleteComment = async (commentId) => {
    if (!postId) return;
    
    setDeletingCommentId(commentId);
    try {
      await deleteComment(postId, commentId);
      setCommentsList(commentsList.filter(c => c.id !== commentId));
      setOpenMenuId(null);
    } catch (error) {
      console.error("Failed to delete comment:", error);
      setCommentError("Failed to delete comment");
    } finally {
      setDeletingCommentId(null);
    }
  };

  const handleEditComment = (comment) => {
    setEditingCommentId(comment.id);
    setEditingText(getCommentText(comment));
    setOpenMenuId(null);
  };

  const handleSaveComment = async (commentId) => {
    if (!editingText.trim()) {
      setCommentError("Comment cannot be empty");
      return;
    }
    
    if (!postId) return;
    
    try {
      await updateComment(postId, commentId, editingText);
      setCommentsList(
        commentsList.map(c =>
          c.id === commentId ? { ...c, text: editingText } : c
        )
      );
      setEditingCommentId(null);
      setEditingText("");
    } catch (error) {
      console.error("Failed to update comment:", error);
      setCommentError("Failed to update comment");
    }
  };

  const handleCancelEdit = () => {
    setEditingCommentId(null);
    setEditingText("");
  };

  const displayLikes = typeof likes === "number" ? likes : 0;

  return (
    <motion.div
      className="w-full max-w-2xl bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow duration-300 overflow-hidden"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      {/* Post Header */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center gap-3">
          <img 
            className="w-12 h-12 rounded-full object-cover" 
            src={ownerImg} 
            alt={`${ownerName}'s profile`}
          />
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-gray-900">{ownerName}</h3>
              {isPro && (
                <span className="bg-gradient-to-r from-yellow-400 to-yellow-600 text-white px-1.5 py-0.5 rounded-full text-xs font-bold">
                  ⭐
                </span>
              )}
            </div>
            <p className="text-sm text-gray-500">{title}</p>
          </div>
        </div>
      </div>

      {/* Post Image */}
      <div className="w-full h-96 overflow-hidden bg-gray-100">
        <img 
          className="w-full h-full object-cover" 
          src={watchImg} 
          loading="lazy" 
          alt="post image"
        />
      </div>

      {/* Post Actions */}
      <div className="px-4 py-3 border-b border-gray-200">
        <div className="flex justify-between items-center text-sm text-gray-600">
          <span>{displayLikes} {displayLikes === 1 ? "like" : "likes"}</span>
          <span>{commentsList.length} {commentsList.length === 1 ? "commentaire" : "commentaires"}</span>
        </div>
      </div>

      {/* Like and Comment Buttons */}
      <div className="px-4 py-2 border-b border-gray-200 flex gap-2">
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={handleLikeClick}
          disabled={!user || !onLike || liking}
          aria-pressed={liked}
          title={!user ? "Log in to like this post" : undefined}
          className="flex-1 flex items-center justify-center gap-2 py-2 rounded-lg hover:bg-gray-100 transition-colors disabled:opacity-50"
        >
          <FontAwesomeIcon
            className="text-lg"
            icon={liked ? faHeartSolid : faHeart}
            style={liked ? { color: "#ef4444" } : { color: "#6B7280" }}
          />
          <span className="text-gray-600">{liked ? "Je n'aime plus" : "J'aime"}</span>
        </motion.button>

        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setShowComments(!showComments)}
          className="flex-1 flex items-center justify-center gap-2 py-2 rounded-lg hover:bg-gray-100 transition-colors"
        >
          <FontAwesomeIcon
            className="text-lg text-gray-600"
            icon={faComment}
          />
          <span className="text-gray-600">Commenter</span>
        </motion.button>
      </div>
      {likeError && <p role="alert" className="px-4 pt-2 text-sm text-red-600">{likeError}</p>}

      {/* Comments Section */}
      <AnimatePresence>
        {showComments && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="overflow-hidden"
          >
            <div className="px-4 py-4 space-y-4 max-h-96 overflow-y-auto">
              {/* Comment Input */}
              {user ? (
                <div className="flex gap-3">
                  <img 
                    className="w-8 h-8 rounded-full object-cover" 
                    src={user.avatar || user.profile_img_url || user.profile_img}
                    alt={user.full_name || user.first_name}
                  />
                  <div className="flex-1 flex flex-col gap-2">
                    <p className="text-sm font-semibold text-gray-900">
                      {user.full_name || user.first_name || "You"}
                    </p>
                    {commentError && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="text-xs text-red-600 bg-red-50 px-2 py-1 rounded"
                      >
                        {commentError}
                      </motion.div>
                    )}
                    <textarea
                      placeholder="Écrivez un commentaire..."
                      value={commentText}
                      onChange={(e) => {
                        setCommentText(e.target.value);
                        setCommentError("");
                      }}
                      onKeyPress={handleKeyPress}
                      rows="2"
                      className="w-full bg-gray-100 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#C40D2E] resize-none"
                    />
                    <div className="flex gap-2">
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={handleSubmitComment}
                        disabled={!commentText.trim() || submittingComment}
                        className="px-4 py-2 bg-[#C40D2E] text-white rounded-lg text-sm font-medium hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {submittingComment ? "Envoi..." : "Envoyer"}
                      </motion.button>
                      <p className="text-xs text-gray-500 flex items-center">
                        Appuyez sur Entrée pour envoyer
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-center text-sm text-gray-500 py-4">Connectez-vous pour commenter</p>
              )}

              {/* Existing Comments */}
              {commentsList && commentsList.length > 0 ? (
                <div className="space-y-3 pt-4 border-t border-gray-200">
                  {commentsList.map((comment, idx) => (
                    <motion.div
                      key={comment.id || idx}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.05 }}
                      className="flex gap-2 relative group"
                    >
                      <img 
                        className="w-8 h-8 rounded-full object-cover" 
                        src={comment.user?.avatar || comment.user?.profile_img_url || comment.user?.profile_img || ownerImg}
                        alt={getCommenterName(comment)}
                      />
                      <div className="flex-1">
                        {editingCommentId === comment.id ? (
                          <div className="bg-gray-100 rounded-lg px-3 py-2 flex flex-col gap-2">
                            <p className="font-semibold text-sm text-gray-900">
                              {getCommenterName(comment)}
                            </p>
                            <textarea
                              value={editingText}
                              onChange={(e) => setEditingText(e.target.value)}
                              className="w-full bg-white rounded px-2 py-1 text-sm outline-none focus:ring-2 focus:ring-[#C40D2E] resize-none"
                              rows="2"
                            />
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleSaveComment(comment.id)}
                                className="px-3 py-1 bg-[#C40D2E] text-white rounded text-xs font-medium hover:bg-red-700"
                              >
                                Enregistrer
                              </button>
                              <button
                                onClick={handleCancelEdit}
                                className="px-3 py-1 bg-gray-300 text-gray-700 rounded text-xs font-medium hover:bg-gray-400"
                              >
                                Annuler
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="bg-gray-100 rounded-lg px-3 py-2">
                            <p className="font-semibold text-sm text-gray-900">
                              {getCommenterName(comment)}
                            </p>
                            <p className="text-sm text-gray-700">{getCommentText(comment)}</p>
                          </div>
                        )}
                      </div>

                      {/* 3-dots Menu Button */}
                      {user &&
                        (user.is_admin || Number(comment.user?.id) === Number(user.id)) &&
                        editingCommentId !== comment.id && (
                        <div className="relative">
                          <motion.button
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => setOpenMenuId(openMenuId === comment.id ? null : comment.id)}
                            className="opacity-0 group-hover:opacity-100 p-1 hover:bg-gray-200 rounded transition-all"
                          >
                            <FontAwesomeIcon icon={faEllipsisV} className="text-gray-500 text-sm" />
                          </motion.button>

                          {/* Dropdown Menu */}
                          <AnimatePresence>
                            {openMenuId === comment.id && (
                              <motion.div
                                initial={{ opacity: 0, y: -5 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -5 }}
                                transition={{ duration: 0.15 }}
                                className="absolute right-0 top-8 bg-white rounded-lg shadow-lg border border-gray-200 z-10"
                              >
                                <motion.button
                                  whileHover={{ backgroundColor: "#f3f4f6" }}
                                  onClick={() => handleEditComment(comment)}
                                  className="w-full px-4 py-2 text-left text-sm text-gray-700 flex items-center gap-2 hover:bg-gray-100 border-b border-gray-100"
                                >
                                  <FontAwesomeIcon icon={faPencil} className="text-blue-500" />
                                  Modifier
                                </motion.button>
                                <motion.button
                                  whileHover={{ backgroundColor: "#f3f4f6" }}
                                  onClick={() => handleDeleteComment(comment.id)}
                                  disabled={deletingCommentId === comment.id}
                                  className="w-full px-4 py-2 text-left text-sm text-red-600 flex items-center gap-2 hover:bg-red-50 disabled:opacity-50"
                                >
                                  <FontAwesomeIcon icon={faTrash} className="text-red-500" />
                                  {deletingCommentId === comment.id ? "Suppression..." : "Supprimer"}
                                </motion.button>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      )}
                    </motion.div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-sm text-gray-500 py-4">Aucun commentaire pour le moment</p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default Galerie_Card;