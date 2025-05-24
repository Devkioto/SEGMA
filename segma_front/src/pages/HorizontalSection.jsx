import React from 'react';
import Watch from '../components/Watch';
import Watchbit from '../components/Watchbit';
function HorizontalSection({dataWatch, dataAuction}) {
    return (
        <section id="horizontal" className="section">
          <div className="content content_1">
            <Watch
              WatchList={dataWatch.exclusive}
              subtitle="Featured Collections"
              title="Exclusive"
            />
          </div>
          <div className="content">
            <Watch
              WatchList={dataWatch.new}
              subtitle="Nouveautés"
              title="New Arrivals"
            />
          </div>
          <div className="content">
            <Watchbit
              WatchList={dataAuction}
              title="Exclusive Auctions"
              subtitle="Limited Edition Watches"
            />
          </div>
        </section>
    );
}

export default HorizontalSection;