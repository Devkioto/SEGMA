import React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTruckFast, faShieldHalved, faCrown, faBellConcierge } from '@fortawesome/free-solid-svg-icons';

const FEATURES = [
  { icon: faTruckFast, title: 'Livraison Express', text: 'Livraison gratuite dans le monde entier' },
  { icon: faShieldHalved, title: 'Garantie 5 Ans', text: 'Protection complète de votre investissement' },
  { icon: faCrown, title: 'Authenticité Garantie', text: 'Certifié et garanti par nos experts' },
  { icon: faBellConcierge, title: 'Service Client', text: 'Assistance personnalisée 24/7' },
];

function FeaturesHome() {
    return (
      // Mobile: 2×2 grid. Desktop (md+): one row, as before.
      <section
        id="features__bottom"
        className="w-full bg-[#ffffff] grid grid-cols-2 gap-x-4 gap-y-8 px-4 py-10 md:flex md:flex-wrap md:items-center md:justify-around md:h-[299px] md:px-0 md:py-0"
      >
        {FEATURES.map(({ icon, title, text }) => (
          <div key={title} className="flex flex-col items-center text-center min-w-0 md:p-[10px] lg:p-0">
            <FontAwesomeIcon icon={icon} className="text-[#C40D2E] text-[24px] md:text-[30px]" />
            <h1 className="mt-2 md:mt-0 text-[15px] md:text-[20px] leading-tight">{title}</h1>
            <p className="mt-1 md:mt-0 text-[11px] md:text-[12px] lg:text-base leading-snug text-gray-600 md:text-inherit">
              {text}
            </p>
          </div>
        ))}
      </section>
    );
}

export default FeaturesHome;
