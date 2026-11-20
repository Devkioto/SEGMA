import React from 'react';
import { motion } from 'framer-motion';
import RolexWatch from "../assets/images/RolexWatch.png";
function RolexHome(props) {
    return (
<>
<div className="md:max-w-[500px]" id="model__section__second">
            <motion.div
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              transition={{ duration: 0.8, ease: "easeOut" }}
            >
              <p className="text-4xl rainbow-text font-bold pb-4">
                The Rolex Daytona Rainbow Rose Gold
              </p>
            </motion.div>
            <p className="mb-4">
              A bold blend of precision and flamboyance. Crafted in Everose
              gold, it stuns with a bezel set with rainbow-colored sapphires
              and diamond hour markers. A true collector’s dream, it merges
              iconic Daytona performance with dazzling, head-turning luxury.
            </p>
            <div className="inline-flex items-center gap-2 mb-4 text-sm border-[2px] border-gray-300 text-gray-400 p-2 rounded-[10px] cursor-not-allowed select-none">
              <span>3D Model</span>
              <span className="text-[10px] font-bold bg-gray-200 text-gray-500 px-1.5 py-0.5 rounded-full">COMING SOON</span>
            </div>
          </div>

          <motion.div
            initial={{ x: 50, opacity: 0 }}
            whileInView={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="md:max-w-[500px] align-center items-center flex flex-col user-select-none"
            id="model__section__first"
          >
            <img
              src={RolexWatch}
              alt="Rolex Watch"
              className="h-auto w-auto user-select-none"
              loading="lazy"
              width="500"
              height="500"
            />
          </motion.div>
</>
    );
}

export default RolexHome;