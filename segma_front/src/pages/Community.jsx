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
import { getGalleryPosts } from '../services/postApi';

// Missing animation variants
const textAnimation = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 }
};

// Missing posts - you need to define this or fetch it


const Community = () => {
  const [selectedPost, setSelectedPost] = useState(null);
  const [isJoining, setIsJoining] = useState(false);
  const { posts, loading, error } = usePost();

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

        {/* Forums Section
        <Community_Section
          sectionTitle="Forums Populaires"
          sectionDescription="Découvrez nos discussions les plus actives"
        >
          {posts?.map(post => ( // Using the posts from usePost hook instead of posts
            <Forum_Card
              key={post.id}
              icon={post.watch_img}
              title={post.title}
              description={post.likes}
            />
          ))}
        </Community_Section> */}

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
                watchImg={post.watch_img_url }
                ownerImg={post.user?.profile_img_url }
                title={post.title || "Post_Test_Hamza"}
                ownerName={post.user?.first_name || "hamza o2"}
                numLikes={post.likes || 120}
                numComments={post.comments?.length || 0}
                onClick={() => setSelectedPost(post)}
              />
            ))
          )}
        </Community_Section>

        {/* Events Section
        <Community_Section
          sectionTitle="Événements à Venir"
          sectionDescription="Ne manquez aucun rendez-vous de l'horlogerie"
        >
          {posts?.map(post => (
            <Event_Card
              key={post.id}
              date={post.created_at}
              place={post.user?.country_region || "Inconnu"}
              title={post.title}
              description={post.description}
            />
          ))}
        </Community_Section> */}
      </div>

      {/* Post Details Modal */}
      <AnimatePresence>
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