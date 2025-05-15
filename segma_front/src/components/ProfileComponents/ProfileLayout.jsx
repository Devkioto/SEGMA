import React from 'react';
import SidebarProfile from '../SidebarProfile';
import Layout from '../Layout';
const ProfileLayout = ({ children }) => {
    return (
        <Layout>
            <div className="flex bg-[#ffffff] flex-wrap">
                <SidebarProfile  />
                <div className="flex-1 mt-14 h-screen ">
                    {children}
                </div>
            </div>
        </Layout>
    );
};

export default ProfileLayout;
