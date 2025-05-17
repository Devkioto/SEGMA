import React from 'react';
import ProfileLayout from './ProfileLayout';

function ProfileOrders(props) {
    return (
        <ProfileLayout>
            <div className="flex flex-col ml-4 mr-4">
                <p className="text-2xl font-bold">My Orders</p>
                <p className="text-lg text-gray-500">You haven’t placed any orders yet</p>
                <p className="text-lg text-blue-500">Search our OMEGA products and start shopping.</p>
            </div>
        </ProfileLayout>
    );
}

export default ProfileOrders;
