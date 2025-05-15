import React from 'react';
import SidebarProfile from '../SidebarProfile';
import Layout from '../Layout';
import Header from '../Header';
const ProfileLayout = ({ children }) => {
    return (
        <>        
        <Header/>
        <div className="flex bg-[#ffffff] flex-wrap ">
            <SidebarProfile  />
            <div className="flex-1 mt-14  ">
                {children}
            </div>
        </div>
        </>
        
    );
};

export default ProfileLayout;
