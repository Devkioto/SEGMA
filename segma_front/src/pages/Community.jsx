import React, { useState, useEffect, useRef, useMemo } from "react";
import Layout from "../components/Layout";
import PageMeta from "../components/PageMeta";
import Galerie_Card from "../components/Galerie_Card";
import { motion, AnimatePresence } from "framer-motion";
import { usePost } from "../hooks/usePost";
import { likePost } from '../services/postApi';
import AddPostForm from "../components/AddPostForm";
import { useSelector } from "react-redux";
import { showAuthGate } from "../utils/authGate";

/* ── Compact card shown in the grid ── */
const PostCard = ({ post, onClick }) => (
  <motion.div
    className="relative cursor-pointer rounded-xl overflow-hidden aspect-[3/4] bg-gray-900 group"
    whileHover={{ y: -4 }}
    transition={{ duration: 0.2 }}
    onClick={onClick}
  >
    {/* Background image */}
    <img
      src={post.watch_img_url}
      alt={post.title || "Post"}
      className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
      loading="lazy"
    />

    {/* Gradient overlay */}
    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

    {/* Pro badge */}
    {post.user?.is_pro && (
      <span className="absolute top-3 right-3 bg-gradient-to-r from-yellow-400 to-yellow-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
        PRO
      </span>
    )}

    {/* Bottom content */}
    <div className="absolute bottom-0 left-0 right-0 p-4">
      <p className="text-white font-semibold text-sm leading-snug mb-3 line-clamp-2">
        {post.title || "Watch Post"}
      </p>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <img
            src={post.user?.avatar || post.user?.profile_img_url || post.user?.profile_img}
            alt={post.user?.full_name || "Member"}
            className="w-6 h-6 rounded-full object-cover border border-white/30"
          />
          <span className="text-white/80 text-xs truncate max-w-[80px]">
            {post.user?.full_name || post.user?.first_name || "Member"}
          </span>
        </div>
        <div className="flex items-center gap-3 text-white/60 text-xs">
          <div className="flex items-center gap-1">
            <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
            </svg>
            {post.likes || 0}
          </div>
          <div className="flex items-center gap-1">
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
            {post.comments?.length || 0}
          </div>
        </div>
      </div>
    </div>
  </motion.div>
);

/* ── Full post modal — centered ── */
const PostModal = ({ post, onClose, onLike }) => (
  <AnimatePresence>
    {post && (
      <>
        {/* Backdrop */}
        <motion.div
          className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        />

        {/* Centered dialog */}
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
          <motion.div
            className="relative w-full max-w-5xl max-h-[94vh] overflow-y-auto rounded-2xl shadow-2xl pointer-events-auto"
            initial={{ opacity: 0, scale: 0.94, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 20 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
          >
            {/* Close button */}
            <button
              onClick={onClose}
              className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-black/40 text-white flex items-center justify-center hover:bg-black/60 transition-colors"
              aria-label="Close"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            <Galerie_Card
              postId={post.id}
              onLike={onLike}
              watchImg={post.watch_img_url}
              watchImg2={post.watch_img_2_url || null}
              watchImg3={post.watch_img_3_url || null}
              description={post.description || ""}
              ownerImg={post.user?.avatar || post.user?.profile_img_url || post.user?.profile_img}
              title={post.title || "Watch Post"}
              ownerName={post.user?.full_name || post.user?.first_name || "Member"}
              numLikes={post.likes || 0}
              isLikedByUser={post.is_liked_by_user}
              isPro={post.user?.is_pro}
              comments={post.comments || []}
            />
          </motion.div>
        </div>
      </>
    )}
  </AnimatePresence>
);

const SORT_OPTIONS = [
  { value: "newest", label: "Newest" },
  { value: "most_liked", label: "Most Liked" },
];

const Community = () => {
  const [showAddPostForm, setShowAddPostForm] = useState(false);
  const [selectedPost, setSelectedPost] = useState(null);
  const [sortBy, setSortBy] = useState("newest");
  const [patches, setPatches] = useState({});
  const { posts, loading, error, refetch, hasMore, isLoadingMore, loadMore } = usePost();
  const authUser = useSelector((s) => s.user?.user);
  const observerTarget = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      entries => {
        if (entries[0].isIntersecting && hasMore && !isLoadingMore && !loading) loadMore();
      },
      { threshold: 0.1 }
    );
    if (observerTarget.current) observer.observe(observerTarget.current);
    return () => { if (observerTarget.current) observer.unobserve(observerTarget.current); };
  }, [hasMore, isLoadingMore, loading, loadMore]);

  // Wrap likePost so we can sync the result back into the grid
  const handleLike = async (postId) => {
    const res = await likePost(postId);
    if (typeof res?.data?.likes === "number") {
      setPatches(prev => ({
        ...prev,
        [postId]: { likes: res.data.likes, is_liked_by_user: res.data.liked },
      }));
      setSelectedPost(prev =>
        prev?.id === postId
          ? { ...prev, likes: res.data.likes, is_liked_by_user: res.data.liked }
          : prev
      );
    }
    return res;
  };

  // Merge server data with any locally applied patches
  const patchedPosts = useMemo(
    () => posts.map(p => patches[p.id] ? { ...p, ...patches[p.id] } : p),
    [posts, patches]
  );

  const sortedPosts = useMemo(() => {
    if (sortBy === "most_liked") return [...patchedPosts].sort((a, b) => (b.likes || 0) - (a.likes || 0));
    return patchedPosts;
  }, [patchedPosts, sortBy]);

  const handlePostAdded = () => { refetch(); setShowAddPostForm(false); };

  if (error) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center min-h-screen gap-4 text-center px-4">
          <svg className="w-14 h-14 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-lg font-semibold text-gray-700">Could not load the community feed</p>
          <p className="text-sm text-gray-400">Please check your connection and try again.</p>
          <button onClick={() => window.location.reload()} className="mt-2 px-6 py-2 bg-[#C40D2E] text-white rounded-md text-sm font-medium hover:bg-[#a00b26] transition-colors">
            Retry
          </button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <PageMeta title="Community" description="Join the SEGMA community — share your passion for luxury watches, explore posts, and connect with collectors worldwide." />

      {/* ── Hero ── */}
      <section className="w-full bg-black pt-28 pb-16 px-6 text-white text-center relative overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-[#C40D2E]/20 blur-[120px] pointer-events-none" />

        <motion.p className="text-xs font-semibold tracking-[4px] uppercase text-[#C40D2E] mb-4" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          SEGMA Community
        </motion.p>
        <motion.h1 className="text-4xl md:text-6xl font-bold leading-tight mb-5 max-w-3xl mx-auto" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          The Collector's Circle
        </motion.h1>
        <motion.p className="text-gray-400 text-lg max-w-xl mx-auto mb-10" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
          Share your collection, discover rare timepieces, and connect with passionate watch enthusiasts worldwide.
        </motion.p>

        <motion.div className="flex flex-wrap justify-center gap-10" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          {[
            { value: posts.length > 0 ? `${posts.length}+` : "—", label: "Posts" },
            { value: posts.filter(p => p.user?.is_pro).length > 0 ? `${posts.filter(p => p.user?.is_pro).length}` : "—", label: "PRO Members" },
            { value: posts.reduce((sum, p) => sum + (p.likes || 0), 0) > 0 ? `${posts.reduce((sum, p) => sum + (p.likes || 0), 0).toLocaleString()}` : "—", label: "Total Likes" },
          ].map(s => (
            <div key={s.label}>
              <p className="text-3xl font-bold">{s.value}</p>
              <p className="text-xs text-gray-500 uppercase tracking-widest mt-1">{s.label}</p>
            </div>
          ))}
        </motion.div>
      </section>

      {/* ── Grid feed ── */}
      <section id="gallery" className="w-full max-w-7xl mx-auto px-4 py-14">
        <div className="flex items-center justify-between mb-8 gap-4 flex-wrap">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Member Posts</h2>
            <p className="text-sm text-gray-400 mt-1">Click any post to explore it</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center bg-gray-100 rounded-xl p-1 gap-1">
              {SORT_OPTIONS.map(opt => (
                <button
                  key={opt.value}
                  onClick={() => setSortBy(opt.value)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    sortBy === opt.value
                      ? "bg-white text-gray-900 shadow-sm"
                      : "text-gray-400 hover:text-gray-600"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <div className="hidden md:flex items-center gap-2 text-sm text-gray-400">
              <span className="w-2 h-2 rounded-full bg-[#C40D2E] animate-pulse" />
              Live feed
            </div>
          </div>
        </div>

        {/* Skeletons */}
        {loading && posts.length === 0 && (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="rounded-xl bg-gray-200 animate-pulse aspect-[3/4]" />
            ))}
          </div>
        )}

        {/* Post cards grid */}
        {sortedPosts.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {sortedPosts.map((post, index) => (
              <motion.div
                key={post.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: (index % 8) * 0.05 }}
              >
                <PostCard post={post} onClick={() => setSelectedPost(post)} />
              </motion.div>
            ))}
          </div>
        )}

        {/* Infinite scroll sentinel */}
        <div ref={observerTarget} className="w-full flex justify-center py-10">
          {isLoadingMore && (
            <div className="w-8 h-8 border-4 border-[#C40D2E] border-t-transparent rounded-full animate-spin" />
          )}
        </div>

        {/* End of feed */}
        {!hasMore && sortedPosts.length > 0 && (
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center text-sm text-gray-400 py-4 border-t border-gray-100">
            You're all caught up · {sortedPosts.length} posts
          </motion.p>
        )}

        {/* Empty state */}
        {!loading && sortedPosts.length === 0 && (
          <div className="flex flex-col items-center justify-center py-24 gap-4 text-center">
            <svg className="w-14 h-14 text-gray-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <p className="text-gray-500 font-medium">No posts yet — be the first to share!</p>
          </div>
        )}
      </section>

      {/* ── Post detail drawer ── */}
      <PostModal post={selectedPost} onClose={() => setSelectedPost(null)} onLike={handleLike} />

      {/* ── Floating add post button ── */}
      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => { if (!authUser) { showAuthGate("post"); return; } setShowAddPostForm(true); }}
        className="fixed bottom-8 right-8 w-14 h-14 bg-[#C40D2E] rounded-full flex items-center justify-center shadow-xl z-40 text-white"
        animate={showAddPostForm ? { rotate: 45 } : { rotate: 0 }}
        aria-label="New post"
      >
        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
        </svg>
      </motion.button>

      {/* ── Add post modal ── */}
      <AnimatePresence>
        {showAddPostForm && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50"
              onClick={() => setShowAddPostForm(false)}
            />
            <AddPostForm onClose={() => setShowAddPostForm(false)} onPostAdded={handlePostAdded} />
          </>
        )}
      </AnimatePresence>
    </Layout>
  );
};

export default Community;
