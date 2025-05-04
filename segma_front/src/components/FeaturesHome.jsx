import React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTruckFast, faShieldHalved, faCrown, faBellConcierge } from '@fortawesome/free-solid-svg-icons';
function FeaturesHome(props) {
    return (
        <>
        <section
        id="features__bottom"
        className="h-[299px] w-full bg-[#ffffff] flex flex-wrap items-center justify-around"
      >
        <div className="flex flex-col items-center">
          <FontAwesomeIcon icon={faTruckFast} className="text-[#C40D2E] text-[30px]" />
          <h1 className="text-[20px]">Livraison Express</h1>
          <p>Livraison gratuite dans le monde entier</p>
        </div>
        <div className="flex flex-col items-center">
          <FontAwesomeIcon icon={faShieldHalved} className="text-[#C40D2E] text-[30px]" />
          <h1 className="text-[20px]">Garantie 5 Ans</h1>
          <p>Protection complète de votre investissement</p>
        </div>
        <div className="flex flex-col items-center">
          <FontAwesomeIcon icon={faCrown} className="text-[#C40D2E] text-[30px]" />
          <h1 className="text-[20px]">Authenticité Garantie</h1>
          <p>Certifié et garanti par nos experts</p>
        </div>
        <div className="flex flex-col items-center">
          <FontAwesomeIcon icon={faBellConcierge} className="text-[#C40D2E] text-[30px]" />
          <h1 className="text-[20px]">Service Client</h1>
          <p>Assistance personnalisée 24/7</p>
        </div>
      </section>   
        </>
    );
}

export default FeaturesHome;