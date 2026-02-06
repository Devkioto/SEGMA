import React, { useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faHeart, faComment } from "@fortawesome/free-regular-svg-icons";
import { faHeart as faHeartSolid } from "@fortawesome/free-solid-svg-icons";
import { motion } from "framer-motion";

const Galerie_Card = ({
  watchImg,
  ownerImg,
  title,
  ownerName,
  numLikes,
  numComments,
  onClick,
  isPro,
  postId,
  onLike,
}) => {
  const [likes, setLikes] = useState(typeof numLikes === "number" ? numLikes : 0);
  const [liked, setLiked] = useState(false);
  const [liking, setLiking] = useState(false);

  const handleLikeClick = async (e) => {
    e.stopPropagation();
    if (!onLike || !postId || liking) return;
    setLiking(true);
    try {
      const res = await onLike(postId);
      const newCount = res?.data?.likes ?? likes + 1;
      setLikes(newCount);
      setLiked(true);
    } catch (_) {}
    setLiking(false);
  };

  const displayLikes = typeof likes === "number" ? likes : 0;
  return (
    <motion.div
      className="h-[328px] w-[384px] rounded-lg bg-white[#F2F3F6] shadow-lg hover:shadow-xl transition-shadow duration-300 ease-in-out flex flex-col items-center justify-center gap-4 relative cursor-pointer"
      initial={{ opacity: 0, y: 50 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      viewport={{ once: false }}
      onClick={onClick} // Add onClick handler
      whileHover={{ scale: 1.03 }} // Add hover animation
      whileTap={{ scale: 0.98 }} // Add tap animation
    >
      <img
        className="w-full h-[192px] rounded-t-lg object-cover"
        src={watchImg}
        loading="lazy"
        alt="watch image"
      />
      <div className="h-[136px] ps-4 flex flex-col items-center justify-center gap-4">
        <div className="w-[336px] h-[48px] flex items-center overflow-hidden gap-4">
          <img 
            className="aspect-square w-[45px] rounded-full object-cover" // Added rounded-full
            src={ownerImg} 
            alt={`${ownerName}'s profile`} // Improved alt text
          />
          <div className="h-[48px]">
            <div className="flex items-center gap-2">
              <h3 className="text-[18px] font-semibold">{title}</h3>
              {isPro && (
                <span className="bg-gradient-to-r from-yellow-400 to-yellow-600 text-white px-1.5 py-0.5 rounded-full text-[10px] font-bold">
                  ⭐
                </span>
              )}
            </div>
            <p className="text-[#6B7280]">{`Par ${ownerName}`}</p>
          </div>
        </div>
        <div className="w-[336px] h-[24px] flex items-center gap-4">
          <button
            type="button"
            onClick={handleLikeClick}
            disabled={!onLike || liking}
            className="flex items-center gap-2 border-0 bg-transparent cursor-pointer p-0 text-inherit hover:opacity-80 disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label="Like"
          >
            <FontAwesomeIcon
              className="text-[18px]"
              icon={liked ? faHeartSolid : faHeart}
              style={liked ? { color: "#ef4444" } : undefined}
            />
            <span className="text-[16px]">{displayLikes}</span>
          </button>
          <span className="flex items-center gap-2">
            <FontAwesomeIcon className="text-[18px]" icon={faComment} />
            <span className="text-[16px]">{numComments}</span>
          </span>
        </div>
      </div>
    </motion.div>
  );
};

export default Galerie_Card;