import React, { useState } from 'react';
import SidebarProfile from '../SidebarProfile';
import Header from '../Header';

const ProfileLayout = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <>
      <Header />
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-[55] md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className="flex bg-white min-h-screen">
        <SidebarProfile isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        <div className="flex-1 mt-14 min-w-0">
          {/* Mobile toggle button */}
          <div className="md:hidden flex items-center gap-3 px-4 py-3 border-b border-gray-100">
            <button
              onClick={() => setSidebarOpen(true)}
              className="p-2 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors"
              aria-label="Open menu"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <span className="text-sm font-semibold text-gray-700">My Account</span>
          </div>
          {children}
        </div>
      </div>
    </>
  );
};

export default ProfileLayout;
