import React, { useState } from "react";
import Layout from "../components/Layout";
import {
  faClock,
  faCrown,
  faNewspaper,
  faTools,
} from "@fortawesome/free-solid-svg-icons";
import Forum_Card from "../components/Forum_Card";
import Community_Section from "../components/Community_Section";
import Galerie_Card from "../components/Galerie_Card";
import Event_Card from "../components/Event_Card";
import { motion, AnimatePresence } from "framer-motion";
import { usePost } from "../hooks/usePost";
import Loading from "../components/Loading";
import PostDetails from "../components/PostDetails";
import { getImageCommunity } from "../utils/imgUtils";
import { getGalleryPosts, likePost } from '../services/postApi';
import AddPostForm from "../components/AddPostForm";

const textAnimation = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 }
};

const Community = () => {
  const [selectedPost, setSelectedPost] = useState(null);
  const [isJoining, setIsJoining] = useState(false);
  const [showAddPostForm, setShowAddPostForm] = useState(false);
  const { posts, loading, error, refetch } = usePost();

  const handleJoinCommunity = async () => {
    setIsJoining(true);
    try {
      const response = await getGalleryPosts();
      console.log(response.data);
    } catch (error) {
      console.error(error);
    } finally {
      setIsJoining(false);
      alert("Bienvenue dans notre communauté!");
    }
  };

  const handlePostAdded = () => {
    refetch();
    setShowAddPostForm(false);
  };

  if (error) {
    return (
      <div className="text-red-500 text-center p-4">
        Erreur de chargement: {error.message}
      </div>
    );
  }

  return (
    <Layout>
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
              disabled={isJoining}
              className="w-[287px] h-[62px] mt-6 bg-[rgb(0,0,0,0.4)] hover:bg-[rgb(0,0,0,0.6)] transition-colors cursor-pointer rounded-md text-center text-[18px] text-white font-medium"
              type="button"
            >
              {isJoining ? "Chargement..." : "Rejoindre la communauté"}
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

        {/* Gallery Section */}
        <Community_Section
          sectionTitle="Galerie des Membres"
          sectionDescription="Découvrez les collections de nos membres"
        >
          {loading ? (
            <Loading />
          ) : (
            posts?.map(post => (
              <Galerie_Card
                key={post.id}
                postId={post.id}
                onLike={likePost}
                watchImg={post.watch_img_url}
                ownerImg={post.user?.avatar || post.user?.profile_img_url || post.user?.profile_img}
                title={post.title || "Post_Test_Hamza"}
                ownerName={post.user?.full_name || post.user?.first_name || "Member"}
                numLikes={post.likes || 0}
                numComments={post.comments?.length || 0}
                onClick={() => setSelectedPost(post)}
                isPro={post.user?.is_pro}
              />
            ))
          )}
        </Community_Section>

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
        
        {/* Post Details Modal */}
        {selectedPost && (
          <PostDetails 
            post={selectedPost} 
            onClose={() => setSelectedPost(null)} 
          />
        )}
      </AnimatePresence>
    </Layout>
  );
};

export default Community;