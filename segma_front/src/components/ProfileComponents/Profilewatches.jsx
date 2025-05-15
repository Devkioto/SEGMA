import React from 'react';
import ProfileLayout from './ProfileLayout';
function Profilewatches(props) {
    return (
        <ProfileLayout>
        <div className="flex  justify-center items-center h-full">
            <div className="text-center">
                <h1 className="text-3xl font-bold">
                    Coming soon...
                </h1>
                <p className="text-gray-600">
                    We are working on this feature. Stay tuned!
                </p>
            </div>
        </div>
        </ProfileLayout>
    );
}

export default Profilewatches;