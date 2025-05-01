import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react'; // Optional: use Heroicons, Lucide, or your own SVG

function ScrollVedio() {
    const [showScrollIndicator, setShowScrollIndicator] = useState(true);

    useEffect(() => {
        const handleScroll = () => {
            if (window.scrollY > 10) {
                setShowScrollIndicator(false);
            } else {
                setShowScrollIndicator(true);
            }
        };

        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);
    return (
        <div className="relative w-full h-screen overflow-hidden bg-[#F5F5F5]">


            <div className="absolute inset-0 flex flex-col justify-center items-center text-center px-6 z-10">
                <motion.h1
                    className="text-4xl md:text-6xl text-[#C40D2E] drop-shadow-md"
                    initial={{ opacity: 0, y: -50 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 1, ease: 'easeOut' }}
                >
                    SEGMA Watches & Auctions – Timeless Luxury, Unmatched Deals
                </motion.h1>

                <motion.p
                    className="mt-6 text-[#000000] text-lg md:text-xl max-w-4xl drop-shadow-sm"
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 1, delay: 0.4, ease: 'easeOut' }}
                >
                    Welcome to SEGMA, your premier destination for luxury and designer watches. Explore our exclusive collection of high-quality timepieces and take part in exciting live auctions to discover rare finds at unbeatable prices. Whether you're a collector, enthusiast, or seeking the perfect gift, SEGMA blends elegance with opportunity—because time is too valuable to waste.
                </motion.p>
            </div>

            {/* Scroll Down Indicator */}
            {showScrollIndicator && (
                <motion.div
                    className="absolute bottom-8 left-1/2 transform -translate-x-1/2 z-20 flex flex-col items-center"
                    animate={{ y: [0, 10, 0] }}
                    transition={{ repeat: Infinity, duration: 2 }}
                    delay={2}
                >
                    <span className="text-black text-sm mb-2 tracking-widest opacity-80">
                        Scroll down
                    </span>
                    <ChevronDown className="w-8 h-8 text-black opacity-80" />
                </motion.div>
            )}

        </div>
    );
}

export default ScrollVedio;
