import React, { useState, useEffect } from 'react';
import ProfileLayout from './ProfileLayout';
import { userPosts, deletePost, likePost } from '../../services/postApi';
import Galerie_Card from '../Galerie_Card';
import { motion } from 'framer-motion';
import Loading from '../Loading';
import { FiTrash2 } from 'react-icons/fi';

function ProfilePosts() {
    const [posts, setPosts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        fetchPosts();
    }, []);

    const fetchPosts = async () => {
        try {
            const response = await userPosts();
            // Backend returns paginated data: { data: [...posts...], current_page, per_page, ... }
            const postsData = response.data?.data || response.data || [];
            setPosts(Array.isArray(postsData) ? postsData : []);
        } catch (err) {
            console.error('Error fetching posts:', err);
            setError(err.response?.data?.message || err.message || 'Failed to fetch posts');
            setPosts([]); // Ensure posts is empty array on error
        } finally {
            setLoading(false);
        }
    };

    const handleDeletePost = async (id) => {
        if (window.confirm('Are you sure you want to delete this post?')) {
            try {
                await deletePost(id);
                fetchPosts();
            } catch (err) {
                setError(err.response?.data?.message || err.message || 'Failed to delete post');
            }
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
                                ownerImg={post.user?.avatar || post.user?.profile_img_url || post.user?.profile_img}
                                title={post.title}
                                description={post.description}
                                ownerName={post.user?.full_name || post.user?.first_name || "Unknown"}
                                numLikes={post.likes || 0}
                                isLikedByUser={post.is_liked_by_user}
                                numComments={post.comments?.length || 0}
                                isPro={post.user?.is_pro}
                            />
                            <button
                                onClick={() => handleDeletePost(post.id)}
                                className="absolute top-2 right-2 bg-red-500 text-white p-2 rounded-full hover:bg-red-600 transition"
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
        </ProfileLayout>
    );
}

export default ProfilePosts;
