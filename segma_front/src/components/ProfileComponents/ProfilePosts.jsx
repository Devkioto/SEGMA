import React, { useState, useEffect } from 'react';
import ProfileLayout from './ProfileLayout';
import { userPosts, deletePost, likePost } from '../../services/postApi';
import Galerie_Card from '../Galerie_Card';
import { motion, AnimatePresence } from 'framer-motion';
import Loading from '../Loading';
import { FiTrash2, FiAlertTriangle } from 'react-icons/fi';

function ProfilePosts() {
    const [posts, setPosts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [confirmDeleteId, setConfirmDeleteId] = useState(null);
    const [deleting, setDeleting] = useState(false);

    useEffect(() => {
        fetchPosts();
    }, []);

    const fetchPosts = async () => {
        try {
            const response = await userPosts();
            const postsData = response.data?.data || response.data || [];
            setPosts(Array.isArray(postsData) ? postsData : []);
        } catch (err) {
            setError(err.response?.data?.message || err.message || 'Failed to fetch posts');
            setPosts([]);
        } finally {
            setLoading(false);
        }
    };

    const handleDeletePost = async () => {
        if (!confirmDeleteId) return;
        setDeleting(true);
        try {
            await deletePost(confirmDeleteId);
            setPosts(prev => prev.filter(p => p.id !== confirmDeleteId));
            setConfirmDeleteId(null);
        } catch (err) {
            setError(err.response?.data?.message || err.message || 'Failed to delete post');
        } finally {
            setDeleting(false);
        }
    };

    if (loading) return (
        <ProfileLayout>
            <div className="flex items-center justify-center min-h-screen">
                <Loading />
            </div>
        </ProfileLayout>
    );

    if (error) return (
        <ProfileLayout>
            <div className="flex items-center justify-center min-h-screen text-red-500 p-4">
                {error}
            </div>
        </ProfileLayout>
    );

    return (
        <ProfileLayout>
            <motion.h1
                className="text-2xl font-bold text-[#C6002F] mt-5 ml-4 mb-5"
                initial={{ opacity: 0, y: 50 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
            >
                Your Posts
            </motion.h1>

            <motion.div
                className='flex flex-wrap justify-start ml-4'
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.3 }}
            >
                {posts.length > 0 ? (
                    posts.map(post => (
                        <motion.div
                            key={post.id}
                            className="relative m-2"
                            initial={{ opacity: 0, scale: 0.5 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ duration: 0.2 }}
                        >
                            <Galerie_Card
                                postId={post.id}
                                onLike={likePost}
                                watchImg={post.watch_img_url || post.watch_img}
                                watchImg2={post.watch_img_2_url || null}
                                watchImg3={post.watch_img_3_url || null}
                                ownerImg={post.user?.avatar || post.user?.profile_img_url || post.user?.profile_img}
                                title={post.title}
                                description={post.description}
                                ownerName={post.user?.full_name || post.user?.first_name || "Unknown"}
                                numLikes={post.likes || 0}
                                isLikedByUser={post.is_liked_by_user}
                                comments={post.comments || []}
                                isPro={post.user?.is_pro}
                            />
                            <button
                                onClick={() => setConfirmDeleteId(post.id)}
                                className="absolute top-2 right-2 bg-white/90 backdrop-blur-sm text-red-500 p-2 rounded-full hover:bg-red-500 hover:text-white transition shadow-md"
                                title="Delete post"
                            >
                                <FiTrash2 size={16} />
                            </button>
                        </motion.div>
                    ))
                ) : (
                    <div className="text-gray-500 ml-4">
                        You have no posts yet.
                    </div>
                )}
            </motion.div>

            {/* ── Custom delete confirmation modal ── */}
            <AnimatePresence>
                {confirmDeleteId && (
                    <>
                        <motion.div
                            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
                            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                            onClick={() => !deleting && setConfirmDeleteId(null)}
                        />
                        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
                            <motion.div
                                className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-sm pointer-events-auto"
                                initial={{ opacity: 0, scale: 0.95, y: 12 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.95, y: 12 }}
                                transition={{ type: "spring", stiffness: 320, damping: 28 }}
                            >
                                <div className="flex items-center gap-3 mb-4">
                                    <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
                                        <FiAlertTriangle className="text-red-500" size={18} />
                                    </div>
                                    <div>
                                        <p className="font-semibold text-gray-900">Delete post?</p>
                                        <p className="text-sm text-gray-500 mt-0.5">This action cannot be undone.</p>
                                    </div>
                                </div>
                                <div className="flex gap-3">
                                    <button
                                        onClick={() => setConfirmDeleteId(null)}
                                        disabled={deleting}
                                        className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition disabled:opacity-50"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        onClick={handleDeletePost}
                                        disabled={deleting}
                                        className="flex-1 py-2.5 rounded-xl bg-red-500 text-white text-sm font-medium hover:bg-red-600 transition disabled:opacity-60 flex items-center justify-center gap-2"
                                    >
                                        {deleting ? (
                                            <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                                            </svg>
                                        ) : "Delete"}
                                    </button>
                                </div>
                            </motion.div>
                        </div>
                    </>
                )}
            </AnimatePresence>
        </ProfileLayout>
    );
}

export default ProfilePosts;
