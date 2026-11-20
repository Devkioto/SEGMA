import React, { useState, useEffect, useRef } from "react";
import Layout from "../components/Layout";
import PageMeta from "../components/PageMeta";
import Galerie_Card from "../components/Galerie_Card";
import { motion, AnimatePresence } from "framer-motion";
import { usePost } from "../hooks/usePost";
import Loading from "../components/Loading";
import { getImageCommunity } from "../utils/imgUtils";
import { likePost } from '../services/postApi';
import AddPostForm from "../components/AddPostForm";

const textAnimation = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 }
};

const Community = () => {
  const [showAddPostForm, setShowAddPostForm] = useState(false);
  const { posts, loading, error, refetch, hasMore, isLoadingMore, loadMore } = usePost();
  const observerTarget = useRef(null);

  // Infinite scroll observer
  useEffect(() => {
    const observer = new IntersectionObserver(
      entries => {
        if (entries[0].isIntersecting && hasMore && !isLoadingMore && !loading) {
          loadMore();
        }
      },
      { threshold: 0.1 }
    );

    if (observerTarget.current) {
      observer.observe(observerTarget.current);
    }

    return () => {
      if (observerTarget.current) {
        observer.unobserve(observerTarget.current);
      }
    };
  }, [hasMore, isLoadingMore, loading, loadMore]);

  const handleJoinCommunity = () => {
    document.getElementById("gallery")?.scrollIntoView({ behavior: "smooth" });
  };

  const handlePostAdded = () => {
    refetch();
    setShowAddPostForm(false);
  };

  if (error) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center min-h-screen gap-4 text-center px-4">
          <svg className="w-14 h-14 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-lg font-semibold text-gray-700">Could not load the community feed</p>
          <p className="text-sm text-gray-400">Please check your connection and try again.</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-2 px-6 py-2 bg-[#C40D2E] text-white rounded-md text-sm font-medium hover:bg-[#a00b26] transition-colors"
          >
            Retry
          </button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <PageMeta title="Community" description="Join the SEGMA community — share your passion for luxury watches, explore posts, and connect with collectors worldwide." />
      <div className="flex flex-col w-full items-center gap-4">
        {/* Hero Section */}
        <div className="h-[564px] w-full flex justify-center items-center relative">
          <div className="w-[831px] flex flex-col items-center z-10 justify-between gap-4">
            <motion.h1
              variants={textAnimation}
              initial="hidden"
              animate="visible"
              className="md:w-[767px] text-wrap text-[#FACC15] text-[64px] text-center align-middle font-medium tracking-tight leading-[1.2]"
            >
              La Passion de l'Horlogerie
            </motion.h1>
            
            <motion.span
              variants={textAnimation}
              initial="hidden"
              animate="visible"
              transition={{ delay: 0.2 }}
              className="md:w-[720px] text-[#D1D5DB] text-[20px] text-wrap text-center align-middle"
            >
              Rejoignez notre communauté passionnée de collectionneurs et
              d'amateurs de montres
            </motion.span>
            
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleJoinCommunity}
              className="w-[287px] h-[62px] mt-6 bg-[rgb(0,0,0,0.4)] hover:bg-[rgb(0,0,0,0.6)] transition-colors cursor-pointer rounded-md text-center text-[18px] text-white font-medium"
              type="button"
            >
              Rejoindre la communauté
            </motion.button>
          </div>
          
          <div className="absolute inset-0">
            <img
              className="h-full w-full object-cover brightness-50"
              src={getImageCommunity("community_show.webp")}
              loading="lazy"
              alt="Montres de collection"
            />
          </div>
        </div>

        {/* Gallery Section - Infinite Scroll Feed */}
        <div id="gallery" className="w-full max-w-2xl mx-auto flex flex-col items-center gap-4 py-8">
          <h2 className="text-[36px] font-semibold text-[#C40D2E] text-center mb-4">
            Galerie des Membres
          </h2>
          <p className="text-[20px] text-[#6B7280] text-center mb-8">
            Découvrez les collections de nos membres
          </p>
          
          {loading && posts.length === 0 ? (
            <Loading />
          ) : (
            <>
              {/* Posts Feed - Vertical Layout */}
              <div className="w-full flex flex-col gap-6">
                {posts?.map((post, index) => (
                  <motion.div
                    key={post.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="w-full">
                    <Galerie_Card
                      postId={post.id}
                      onLike={likePost}
                      watchImg={post.watch_img_url}
                      ownerImg={post.user?.avatar || post.user?.profile_img_url || post.user?.profile_img}
                      title={post.title || "Post_Test_Hamza"}
                      ownerName={post.user?.full_name || post.user?.first_name || "Member"}
                      numLikes={post.likes || 0}
                      isLikedByUser={post.is_liked_by_user}
                      numComments={post.comments?.length || 0}
                      isPro={post.user?.is_pro}
                      comments={post.comments || []}
                    />
                  </motion.div>
                ))}
              </div>

              {/* Infinite Scroll Observer Target */}
              <div ref={observerTarget} className="w-full flex justify-center py-8">
                {isLoadingMore && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-center">
                    <div className="inline-block">
                      <div className="w-8 h-8 border-4 border-[#C40D2E] border-t-transparent rounded-full animate-spin"></div>
                    </div>
                    <p className="text-[#6B7280] mt-2">Chargement de plus de posts...</p>
                  </motion.div>
                )}
              </div>

              {!hasMore && posts.length > 0 && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-center py-8">
                  <div className="inline-block mb-3 text-[10px]">
                    <Loading />
                  </div>
                  <p className="text-[#6B7280] text-sm">Vous avez atteint la fin de la galerie</p>
                </motion.div>
              )}
            </>
          )}
        </div>

        {/* Floating Add Post Button */}
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={() => setShowAddPostForm(true)}
          className="fixed bottom-8 right-8 w-16 h-16 bg-[#FACC15] rounded-full flex items-center justify-center text-3xl text-white shadow-lg z-40"
          animate={showAddPostForm ? { rotate: 45 } : { rotate: 0 }}
        >
          +
        </motion.button>
      </div>

      {/* Modals */}
      <AnimatePresence>
        {/* Backdrop */}
        {showAddPostForm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0  bg-opacity-30 backdrop-blur-md z-40"
            onClick={() => setShowAddPostForm(false)}
          />
        )}
        
        {/* Add Post Form */}
        {showAddPostForm && (
          <AddPostForm 
            onClose={() => setShowAddPostForm(false)} 
            onPostAdded={handlePostAdded}
          />
        )}
      </AnimatePresence>
    </Layout>
  );
};

export default Community;