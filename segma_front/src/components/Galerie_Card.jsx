import React, { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faHeart, faComment } from "@fortawesome/free-regular-svg-icons";
import { faHeart as faHeartSolid, faEllipsisV, faTrash, faPencil } from "@fortawesome/free-solid-svg-icons";
import { motion, AnimatePresence } from "framer-motion";
import { useSelector } from "react-redux";
import { addComment, deleteComment, updateComment } from "../services/postApi";
import { showAuthGate } from "../utils/authGate";

const getCommentText = (c) => c.text ?? c.comment ?? "";

const getCommenterName = (c) =>
  c.user?.name ||
  c.user?.full_name ||
  [c.user?.first_name, c.user?.last_name].filter(Boolean).join(" ") ||
  "Anonymous";

const Galerie_Card = ({
  watchImg,
  watchImg2 = null,
  watchImg3 = null,
  description = "",
  ownerImg,
  title,
  ownerName,
  numLikes,
  isLikedByUser = false,
  isPro,
  postId,
  onLike,
  comments = [],
}) => {
  const allImages = [watchImg, watchImg2, watchImg3].filter(Boolean);
  const [activeImg, setActiveImg] = useState(0);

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
  const [replyingTo, setReplyingTo] = useState(null);
  const [replyText, setReplyText] = useState("");

  const user = useSelector((s) => s.user?.user);

  useEffect(() => {
    setLikes(typeof numLikes === "number" ? numLikes : 0);
    setLiked(Boolean(isLikedByUser));
  }, [isLikedByUser, numLikes, postId]);

  const handleLikeClick = async (e) => {
    e.stopPropagation();
    if (!user) { showAuthGate("like"); return; }
    if (!onLike || !postId || liking) return;
    setLiking(true);
    setLikeError("");
    try {
      const res = await onLike(postId);
      const nextLiked = typeof res?.data?.liked === "boolean" ? res.data.liked : !liked;
      setLiked(nextLiked);
      setLikes(typeof res?.data?.likes === "number" ? res.data.likes : Math.max(0, likes + (nextLiked ? 1 : -1)));
    } catch (err) {
      setLikeError(err.response?.data?.message || "Failed to update like.");
    } finally {
      setLiking(false);
    }
  };

  const handleSubmitComment = async () => {
    if (!commentText.trim()) { setCommentError("Comment cannot be empty"); return; }
    if (!user) { showAuthGate("comment"); return; }
    if (!postId || submittingComment) return;
    setCommentError("");
    setSubmittingComment(true);
    try {
      const res = await addComment(postId, commentText);
      setCommentsList((prev) => [...prev, {
        id: res.data?.id || Date.now(),
        text: commentText,
        user: { id: user.id, name: user.full_name || user.first_name || "Anonymous", avatar: user.avatar || user.profile_img_url || user.profile_img },
        created_at: new Date().toISOString(),
      }]);
      setCommentText("");
    } catch (err) {
      setCommentError(err.response?.data?.message || "Failed to submit comment");
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    if (!postId) return;
    setDeletingCommentId(commentId);
    try {
      await deleteComment(postId, commentId);
      setCommentsList((prev) => prev.filter(c => c.id !== commentId));
      setOpenMenuId(null);
    } catch {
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
    if (!editingText.trim() || !postId) return;
    try {
      await updateComment(postId, commentId, editingText);
      setCommentsList((prev) => prev.map(c => c.id === commentId ? { ...c, text: editingText } : c));
      setEditingCommentId(null);
      setEditingText("");
    } catch {
      setCommentError("Failed to update comment");
    }
  };

  const handleSubmitReply = async (parentId) => {
    if (!replyText.trim() || !user || !postId) return;
    try {
      const res = await addComment(postId, replyText, parentId);
      setCommentsList((prev) => [...prev, {
        id: res.data?.id || Date.now(),
        text: replyText,
        parent_id: parentId,
        user: { id: user.id, name: user.full_name || user.first_name || "Anonymous", avatar: user.avatar || user.profile_img_url || user.profile_img },
        created_at: new Date().toISOString(),
      }]);
      setReplyText("");
      setReplyingTo(null);
    } catch {
      // silent
    }
  };

  const displayLikes = typeof likes === "number" ? likes : 0;
  const topLevelComments = commentsList.filter(c => !c.parent_id);

  return (
    <div className="w-full bg-[#f5f5f5] rounded-2xl overflow-hidden shadow-xl flex flex-col md:flex-row md:items-stretch">

      {/* ── LEFT: image + thumbnails ── */}
      <div className="md:w-[42%] flex-shrink-0 flex flex-col bg-[#e8e8e8]">
        <div className="aspect-[4/5] overflow-hidden relative">
          <AnimatePresence mode="wait">
            <motion.img
              key={activeImg}
              src={allImages[activeImg]}
              alt={title}
              className="w-full h-full object-cover"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
            />
          </AnimatePresence>
        </div>

        {allImages.length > 1 && (
          <div className="flex gap-2 p-3 bg-[#e0e0e0]">
            {allImages.map((src, i) => (
              <button
                key={i}
                onClick={() => setActiveImg(i)}
                className={`w-16 h-16 rounded-lg overflow-hidden flex-shrink-0 ring-2 transition-all ${
                  activeImg === i ? "ring-[#C40D2E]" : "ring-transparent opacity-50 hover:opacity-80"
                }`}
              >
                <img src={src} alt={`view ${i + 1}`} className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ── RIGHT: everything scrollable ── */}
      <div className="md:w-1/2 flex flex-col border-l border-black/5 overflow-y-auto">

        {/* Author */}
        <div className="px-5 py-4 flex items-center gap-3 border-b border-black/5 flex-shrink-0">
          <div className="relative flex-shrink-0">
            <img className="w-8 h-8 rounded-full object-cover ring-2 ring-black/10" src={ownerImg} alt={ownerName} />
            {isPro && (
              <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-full flex items-center justify-center text-[8px]">⭐</span>
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-gray-900 text-sm">{ownerName}</span>
              {isPro && <span className="text-[10px] font-bold text-yellow-600 uppercase tracking-wider">PRO</span>}
            </div>
          </div>
        </div>

        {/* Title + description */}
        <div className="px-5 pt-5 pb-4 flex flex-col gap-3 flex-shrink-0">
          <h3 className="text-gray-900 font-bold text-lg leading-snug">{title}</h3>
          <div className="w-8 h-0.5 bg-[#C40D2E] rounded-full" />
          <p className="text-gray-500 text-sm leading-relaxed whitespace-pre-line">
            {description || <span className="text-gray-300 italic">No description</span>}
          </p>
        </div>

        {/* Stats row */}
        <div className="px-5 pb-2 flex items-center gap-4 text-xs text-gray-400 flex-shrink-0">
          <span>{displayLikes} {displayLikes === 1 ? "like" : "likes"}</span>
          <span>{topLevelComments.length} {topLevelComments.length === 1 ? "comment" : "comments"}</span>
        </div>

        {likeError && <p role="alert" className="px-5 text-xs text-red-500 pb-1">{likeError}</p>}

        {/* Action buttons */}
        <div className="px-4 py-2 flex gap-1 border-t border-black/5 flex-shrink-0">
          <motion.button
            whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
            onClick={handleLikeClick}
            disabled={!user || !onLike || liking}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl hover:bg-black/5 transition-colors disabled:opacity-40 text-sm"
          >
            <FontAwesomeIcon icon={liked ? faHeartSolid : faHeart} className={liked ? "text-[#C40D2E]" : "text-gray-400"} />
            <span className={liked ? "text-[#C40D2E] font-medium" : "text-gray-500"}>{liked ? "Unlike" : "Like"}</span>
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
            onClick={() => { if (!user) { showAuthGate("comment"); return; } setShowComments(!showComments); }}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl hover:bg-black/5 transition-colors text-sm ${showComments ? "bg-black/5" : ""}`}
          >
            <FontAwesomeIcon icon={faComment} className={showComments ? "text-gray-600" : "text-gray-400"} />
            <span className={showComments ? "text-gray-700 font-medium" : "text-gray-500"}>
              {showComments ? "Hide" : "Comment"}
            </span>
          </motion.button>
        </div>

        {/* Comments — expands inside the right column */}
        <AnimatePresence>
          {showComments && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.28 }}
              className="overflow-hidden border-t border-black/5 flex-shrink-0"
            >
              <div className="px-5 pt-4 pb-5 space-y-4">

                {/* Input */}
                {user ? (
                  <div className="flex gap-3">
                    <img className="w-8 h-8 rounded-full object-cover flex-shrink-0 ring-1 ring-black/10"
                      src={user.avatar || user.profile_img_url || user.profile_img} alt="" />
                    <div className="flex-1 space-y-1.5">
                      {commentError && <p className="text-xs text-red-500 bg-red-50 px-3 py-1.5 rounded-lg">{commentError}</p>}
                      <div className="flex gap-2 items-center bg-white rounded-xl px-3 py-2 ring-1 ring-black/8 focus-within:ring-[#C40D2E]/40 transition-all">
                        <input
                          placeholder="Add a comment…"
                          value={commentText}
                          onChange={(e) => { setCommentText(e.target.value); setCommentError(""); }}
                          onKeyPress={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSubmitComment(); } }}
                          className="flex-1 bg-transparent text-sm text-gray-800 placeholder-gray-300 outline-none"
                        />
                        <button onClick={handleSubmitComment} disabled={!commentText.trim() || submittingComment}
                          className="text-xs font-semibold text-[#C40D2E] disabled:text-gray-300 transition-colors">
                          {submittingComment ? "…" : "Post"}
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-center text-xs text-gray-400 py-2">Log in to comment</p>
                )}

                {/* List */}
                {topLevelComments.length > 0 ? (
                  <div className="space-y-3 pt-2 border-t border-black/5">
                    {topLevelComments.map((comment, idx) => {
                      const replies = commentsList.filter(c => c.parent_id === comment.id);
                      return (
                        <motion.div key={comment.id || idx} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.04 }}>
                          <div className="flex gap-2.5 group relative">
                            <img className="w-7 h-7 rounded-full object-cover flex-shrink-0 ring-1 ring-black/10"
                              src={comment.user?.avatar || comment.user?.profile_img_url || comment.user?.profile_img || ownerImg}
                              alt={getCommenterName(comment)} />
                            <div className="flex-1 min-w-0">
                              {editingCommentId === comment.id ? (
                                <div className="bg-white rounded-xl px-3 py-2 space-y-2 ring-1 ring-black/8">
                                  <p className="text-xs font-semibold text-gray-700">{getCommenterName(comment)}</p>
                                  <textarea value={editingText} onChange={(e) => setEditingText(e.target.value)}
                                    className="w-full bg-gray-50 rounded-lg px-2 py-1 text-sm text-gray-800 outline-none focus:ring-1 focus:ring-[#C40D2E]/30 resize-none" rows="2" />
                                  <div className="flex gap-2">
                                    <button onClick={() => handleSaveComment(comment.id)} className="px-3 py-1 bg-[#C40D2E] text-white rounded-lg text-xs font-medium">Save</button>
                                    <button onClick={() => { setEditingCommentId(null); setEditingText(""); }} className="px-3 py-1 bg-gray-100 text-gray-600 rounded-lg text-xs font-medium">Cancel</button>
                                  </div>
                                </div>
                              ) : (
                                <div className="bg-white rounded-xl px-3 py-2 ring-1 ring-black/5">
                                  <p className="text-xs font-semibold text-gray-800 mb-0.5">{getCommenterName(comment)}</p>
                                  <p className="text-sm text-gray-600 leading-relaxed">{getCommentText(comment)}</p>
                                </div>
                              )}
                              {user && editingCommentId !== comment.id && (
                                <button onClick={() => setReplyingTo(replyingTo === comment.id ? null : comment.id)}
                                  className="mt-1 ml-2 text-[11px] text-gray-400 hover:text-[#C40D2E] transition-colors font-medium">
                                  {replyingTo === comment.id ? "Cancel" : "Reply"}
                                </button>
                              )}
                              <AnimatePresence>
                                {replyingTo === comment.id && (
                                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                                    className="mt-2 flex gap-2 overflow-hidden">
                                    <img className="w-6 h-6 rounded-full object-cover flex-shrink-0 ring-1 ring-black/10"
                                      src={user.avatar || user.profile_img_url || user.profile_img} alt="You" />
                                    <div className="flex-1 flex gap-2 items-center bg-white rounded-xl px-3 py-1.5 ring-1 ring-black/8 focus-within:ring-[#C40D2E]/30">
                                      <input autoFocus type="text" value={replyText}
                                        onChange={(e) => setReplyText(e.target.value)}
                                        onKeyDown={(e) => { if (e.key === "Enter") handleSubmitReply(comment.id); }}
                                        placeholder={`Reply to ${getCommenterName(comment)}…`}
                                        className="flex-1 bg-transparent text-xs text-gray-800 placeholder-gray-300 outline-none" />
                                      <button onClick={() => handleSubmitReply(comment.id)} disabled={!replyText.trim()}
                                        className="text-xs font-semibold text-[#C40D2E] disabled:text-gray-300 transition-colors">Post</button>
                                    </div>
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </div>

                            {user && (user.is_admin || Number(comment.user?.id) === Number(user.id)) && editingCommentId !== comment.id && (
                              <div className="relative flex-shrink-0">
                                <motion.button whileTap={{ scale: 0.9 }}
                                  onClick={() => setOpenMenuId(openMenuId === comment.id ? null : comment.id)}
                                  className="opacity-0 group-hover:opacity-100 p-1.5 hover:bg-black/5 rounded-lg transition-all">
                                  <FontAwesomeIcon icon={faEllipsisV} className="text-gray-400 text-xs" />
                                </motion.button>
                                <AnimatePresence>
                                  {openMenuId === comment.id && (
                                    <motion.div initial={{ opacity: 0, y: -4, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -4, scale: 0.95 }}
                                      transition={{ duration: 0.12 }}
                                      className="absolute right-0 top-8 bg-white border border-black/8 rounded-xl shadow-lg z-10 min-w-[130px] overflow-hidden">
                                      <button onClick={() => handleEditComment(comment)} className="w-full px-4 py-2.5 text-left text-sm text-gray-700 flex items-center gap-2.5 hover:bg-gray-50 border-b border-black/5">
                                        <FontAwesomeIcon icon={faPencil} className="text-blue-500 text-xs" /> Edit
                                      </button>
                                      <button onClick={() => handleDeleteComment(comment.id)} disabled={deletingCommentId === comment.id}
                                        className="w-full px-4 py-2.5 text-left text-sm text-red-500 flex items-center gap-2.5 hover:bg-red-50 disabled:opacity-50">
                                        <FontAwesomeIcon icon={faTrash} className="text-xs" />
                                        {deletingCommentId === comment.id ? "Deleting…" : "Delete"}
                                      </button>
                                    </motion.div>
                                  )}
                                </AnimatePresence>
                              </div>
                            )}
                          </div>

                          {replies.length > 0 && (
                            <div className="ml-9 mt-2 space-y-2 pl-3 border-l-2 border-gray-200">
                              {replies.map((reply, ri) => (
                                <motion.div key={reply.id || ri} initial={{ opacity: 0, x: -4 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: ri * 0.04 }} className="flex gap-2 group/reply">
                                  <img className="w-6 h-6 rounded-full object-cover flex-shrink-0 ring-1 ring-black/10"
                                    src={reply.user?.avatar || reply.user?.profile_img_url || ownerImg} alt={getCommenterName(reply)} />
                                  <div className="bg-white rounded-xl px-3 py-1.5 flex-1 ring-1 ring-black/5">
                                    <p className="text-[11px] font-semibold text-gray-700">{getCommenterName(reply)}</p>
                                    <p className="text-xs text-gray-500">{getCommentText(reply)}</p>
                                  </div>
                                  {user && (user.is_admin || Number(reply.user?.id) === Number(user.id)) && (
                                    <button
                                      onClick={() => handleDeleteComment(reply.id)}
                                      disabled={deletingCommentId === reply.id}
                                      className="opacity-0 group-hover/reply:opacity-100 self-start mt-1 p-1 hover:bg-red-50 rounded-lg transition-all disabled:opacity-50"
                                      title="Delete reply"
                                    >
                                      <FontAwesomeIcon icon={faTrash} className="text-red-400 text-[10px]" />
                                    </button>
                                  )}
                                </motion.div>
                              ))}
                            </div>
                          )}
                        </motion.div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-center text-xs text-gray-400 py-3">No comments yet — be the first!</p>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default Galerie_Card;
