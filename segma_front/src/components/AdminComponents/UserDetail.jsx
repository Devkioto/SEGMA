import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faX, faTrash, faStar, faCalendar, faEnvelope } from "@fortawesome/free-solid-svg-icons";
import { getUserPosts, deletePost } from "../../services/postApi";
import { setUserPro, setUserBiddingLimit } from "../../services/userApi";
import { formatCurrency } from "../../utils/cartUtils";
import { showToast } from "../../utils/toast";
import "./UserDetail.css";

function UserDetail({ user, onClose, onUserChange }) {
  const [isPro, setIsPro] = useState(Boolean(user?.is_pro));
  const [confirmPro, setConfirmPro] = useState(false);
  const [savingPro, setSavingPro] = useState(false);

  useEffect(() => setIsPro(Boolean(user?.is_pro)), [user?.id, user?.is_pro]);

  // Bidding limit (the most this user may bid on one auction)
  const [limitInput, setLimitInput] = useState(user?.bidding_limit != null ? String(user.bidding_limit) : "");
  const [savedLimit, setSavedLimit] = useState(user?.bidding_limit ?? null);
  const [savingLimit, setSavingLimit] = useState(false);
  useEffect(() => {
    setSavedLimit(user?.bidding_limit ?? null);
    setLimitInput(user?.bidding_limit != null ? String(user.bidding_limit) : "");
  }, [user?.id, user?.bidding_limit]);

  const handleSaveLimit = async (value) => {
    setSavingLimit(true);
    try {
      const next = value === "" || value == null ? null : Number(value);
      const res = await setUserBiddingLimit(user.id, next);
      const saved = res.data?.user?.bidding_limit ?? null;
      setSavedLimit(saved);
      setLimitInput(saved != null ? String(saved) : "");
      onUserChange?.({ ...user, is_pro: isPro, bidding_limit: saved });
      showToast({ icon: "💰", title: saved ? `Limit set to ${formatCurrency(saved)}` : "Bidding limit removed", message: user.email });
    } catch (error) {
      showToast({ icon: "⚠️", title: "Could not save the limit", message: error.response?.data?.message || error.message });
    } finally {
      setSavingLimit(false);
    }
  };

  const identityStatus = user?.identity_status ?? "none";
  const identityLabel = {
    approved: ["Verified", "text-green-700"],
    pending: ["Waiting for review (Verifications)", "text-amber-700"],
    rejected: ["Rejected — waiting for new documents", "text-[#C40D2E]"],
    none: ["Not sent yet", "text-gray-500"],
  }[identityStatus] ?? ["Unknown", "text-gray-500"];

  const handleTogglePro = async () => {
    const next = !isPro;
    setSavingPro(true);
    try {
      const res = await setUserPro(user.id, next);
      const updated = Boolean(res.data?.user?.is_pro ?? next);
      setIsPro(updated);
      onUserChange?.({ ...user, is_pro: updated, bidding_limit: savedLimit });
      showToast({
        icon: "⭐",
        title: res.data?.message ?? (updated ? "PRO membership given." : "PRO membership removed."),
        message: `${user.first_name ?? ""} ${user.last_name ?? ""}`.trim() || user.email,
      });
      setConfirmPro(false);
    } catch (error) {
      showToast({
        icon: "⚠️",
        title: "Could not change PRO membership",
        message: error.response?.data?.message || error.message,
      });
    } finally {
      setSavingPro(false);
    }
  };

  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingPostId, setDeletingPostId] = useState(null);

  useEffect(() => {
    if (user?.id) {
      fetchUserPosts();
    }
  }, [user?.id]);

  const fetchUserPosts = async () => {
    try {
      setLoading(true);
      const response = await getUserPosts(user.id);
      const postsData = response.data?.data || response.data || [];
      setPosts(Array.isArray(postsData) ? postsData : []);
    } catch (error) {
      console.error("Error fetching user posts:", error);
      setPosts([]);
    } finally {
      setLoading(false);
    }
  };

  const handleDeletePost = async (postId) => {
    if (!window.confirm("Are you sure you want to delete this post?")) return;

    try {
      setDeletingPostId(postId);
      await deletePost(postId);
      setPosts(posts.filter((p) => p.id !== postId));
      alert("Post deleted successfully!");
    } catch (error) {
      console.error("Error deleting post:", error);
      alert("Error deleting post: " + error.message);
    } finally {
      setDeletingPostId(null);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  return (
    <motion.div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 overflow-y-auto py-8"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}>
      <motion.div
        className="bg-white shadow-xl rounded-2xl max-w-4xl w-full mx-4 p-8 relative max-h-[90vh] overflow-y-auto"
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}>
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-500 hover:text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-full p-2 transition-colors"
          aria-label="Close">
          <FontAwesomeIcon icon={faX} className="w-5 h-5" />
        </button>

        {/* User Profile Section */}
        <motion.div
          className="mb-8"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-start gap-6 bg-gradient-to-r from-[#C40D2E]/10 to-transparent p-6 rounded-xl">
            {/* User Avatar */}
            <div className="flex-shrink-0">
              {user?.profile_img_url || user?.profile_img ? (
                <img
                  src={user?.profile_img_url || user?.profile_img}
                  alt={user?.first_name}
                  className="w-24 h-24 rounded-full object-cover border-4 border-[#C40D2E]"
                />
              ) : (
                <div className="w-24 h-24 rounded-full bg-gradient-to-br from-[#C40D2E] to-red-600 flex items-center justify-center text-white text-2xl font-bold">
                  {user?.first_name?.charAt(0)}{user?.last_name?.charAt(0)}
                </div>
              )}
            </div>

            {/* User Info */}
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-4">
                <h2 className="text-3xl font-bold text-gray-800">
                  {user?.first_name} {user?.last_name}
                </h2>
                {isPro && (
                  <span className="bg-yellow-500 text-white px-3 py-1 rounded-full text-sm font-bold flex items-center gap-1">
                    <FontAwesomeIcon icon={faStar} /> PRO
                  </span>
                )}
              </div>

              <div className="space-y-2 text-gray-600">
                <p className="flex items-center gap-2">
                  <FontAwesomeIcon icon={faEnvelope} className="text-[#C40D2E]" />
                  <span>
                    <span className="font-semibold">Email:</span> {user?.email}
                  </span>
                </p>
                <p className="flex items-center gap-2">
                  <FontAwesomeIcon icon={faCalendar} className="text-[#C40D2E]" />
                  <span>
                    <span className="font-semibold">Member Since:</span>{" "}
                    {formatDate(user?.created_at)}
                  </span>
                </p>
                {/* PRO membership: only PRO members can bid and chat in auctions */}
                <div className="pt-3">
                  <div className="flex flex-wrap items-center gap-3 rounded-xl bg-white/80 ring-1 ring-black/5 px-4 py-3">
                    <div className="flex-1 min-w-[180px]">
                      <p className="text-sm font-semibold text-gray-800">
                        PRO membership:{" "}
                        <span className={isPro ? "text-yellow-600" : "text-gray-500"}>
                          {isPro ? "Active" : "Not PRO"}
                        </span>
                      </p>
                      <p className="text-xs text-gray-500">
                        {isPro ? "Can bid and chat in live auctions." : "Cannot bid or chat in live auctions."}
                      </p>
                    </div>
                    {confirmPro ? (
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-gray-600">
                          {isPro ? "Remove PRO?" : "Give PRO?"}
                        </span>
                        <button
                          type="button"
                          onClick={handleTogglePro}
                          disabled={savingPro}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold text-white disabled:opacity-60 flex items-center gap-1.5 ${isPro ? "bg-[#C40D2E] hover:bg-red-700" : "bg-yellow-500 hover:bg-yellow-600"}`}>
                          {savingPro && <span className="w-3 h-3 border-2 border-white/40 border-t-white rounded-full animate-spin" />}
                          Yes
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmPro(false)}
                          disabled={savingPro}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-gray-100 text-gray-700 hover:bg-gray-200">
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmPro(true)}
                        className={`px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-colors ${isPro ? "bg-gray-100 text-gray-700 hover:bg-gray-200" : "bg-yellow-500 text-white hover:bg-yellow-600"}`}>
                        <FontAwesomeIcon icon={faStar} />
                        {isPro ? "Remove PRO" : "Give PRO"}
                      </button>
                    )}
                  </div>
                </div>
                {/* Identity + bidding limit: both needed (with PRO) to bid */}
                <div className="rounded-xl bg-white/80 ring-1 ring-black/5 px-4 py-3 space-y-3">
                  <p className="text-sm">
                    <span className="font-semibold text-gray-800">Identity: </span>
                    <span className={identityLabel[1]}>{identityLabel[0]}</span>
                  </p>
                  <div className="flex flex-wrap items-end gap-2">
                    <label className="block">
                      <span className="block text-xs font-semibold text-gray-600 mb-1">
                        Bidding limit {savedLimit ? `(now ${formatCurrency(savedLimit)})` : "(not set: cannot bid)"}
                      </span>
                      <input
                        type="number"
                        min="0"
                        step="100"
                        value={limitInput}
                        onChange={(e) => setLimitInput(e.target.value)}
                        placeholder="e.g. 20000"
                        className="h-9 w-40 rounded-lg border border-gray-200 px-3 text-sm focus:border-[#C40D2E] focus:outline-none"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => handleSaveLimit(limitInput)}
                      disabled={savingLimit || limitInput === "" || Number(limitInput) === Number(savedLimit)}
                      className="h-9 px-4 rounded-lg bg-[#C40D2E] text-white text-sm font-semibold hover:bg-red-700 disabled:opacity-50">
                      Save limit
                    </button>
                    {savedLimit ? (
                      <button
                        type="button"
                        onClick={() => handleSaveLimit(null)}
                        disabled={savingLimit}
                        className="h-9 px-3 rounded-lg bg-gray-100 text-gray-700 text-sm font-semibold hover:bg-gray-200 disabled:opacity-50">
                        Remove
                      </button>
                    ) : null}
                  </div>
                </div>
                {user?.phone && (
                  <p>
                    <span className="font-semibold">Phone:</span> {user?.phone}
                  </p>
                )}
              </div>
            </div>
          </div>
        </motion.div>

        {/* Posts Section */}
        <motion.div
          className="mt-8"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}>
          <h3 className="text-2xl font-bold text-gray-800 mb-6">
            User's Posts ({posts.length})
          </h3>

          {loading ? (
            <div className="flex justify-center items-center h-40">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#C40D2E]"></div>
            </div>
          ) : posts.length > 0 ? (
            <div className="space-y-4">
              <AnimatePresence>
                {posts.map((post, index) => (
                  <motion.div
                    key={post.id}
                    className="border-l-4 border-[#C40D2E] bg-white rounded-lg p-4 shadow-md hover:shadow-lg transition-shadow"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    transition={{ delay: index * 0.05 }}>
                    <div className="flex items-start gap-4">
                      {/* Post Image */}
                      {post?.watch_img_url && (
                        <img
                          src={post?.watch_img_url}
                          alt={post?.title}
                          className="w-20 h-20 rounded-lg object-cover flex-shrink-0"
                        />
                      )}

                      {/* Post Info */}
                      <div className="flex-1">
                        <h4 className="font-bold text-gray-800 text-lg mb-2">
                          {post?.title}
                        </h4>
                        <p className="text-gray-600 text-sm mb-3 line-clamp-2">
                          {post?.description}
                        </p>
                        <div className="flex items-center gap-4 text-sm text-gray-500">
                          <span>
                            {post?.comments?.length || 0} comments
                          </span>
                          <span>
                            {post?.likes || 0} likes
                          </span>
                          <span>
                            {formatDate(post?.created_at)}
                          </span>
                        </div>
                      </div>

                      {/* Delete Button */}
                      <button
                        onClick={() => handleDeletePost(post.id)}
                        disabled={deletingPostId === post.id}
                        className="p-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors disabled:opacity-50 flex-shrink-0"
                        title="Delete post">
                        <FontAwesomeIcon
                          icon={faTrash}
                          className={
                            deletingPostId === post.id ? "animate-spin" : ""
                          }
                        />
                      </button>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          ) : (
            <div className="bg-gray-100 rounded-lg p-8 text-center">
              <p className="text-gray-500 text-lg">No posts yet</p>
            </div>
          )}
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

export default UserDetail;
