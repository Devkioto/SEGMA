import React from "react";
import { useUser } from "../hooks/useUser";
import Loading from "../components/Loading";
import ProfileLayout from "../components/ProfileComponents/ProfileLayout";
const Profile = () => {
  const { user, loading } = useUser();

  const backgroundimg = "/Profile_img/ProfileBackground.webp";

  return (
    <ProfileLayout>
      {loading ? (
        <Loading />
      ) : (
        <>
          <div
            className="h-[280px] w-full flex items-center justify-center bg-no-repeat bg-center bg-cover"
            style={{ backgroundImage: `url(${backgroundimg})` }}>
            <div className="text-center">
              <p className="uppercase text-[#555555] text-[14px] ">My SEGMA</p>
              <h1 className="text-center uppercase text-[#555555]  mb-[25px] text-[30px] tracking-[1.2px] leading-[39.99px] my-0 mx-0 ">
                <strong>WELCOME {user?.full_name || [user?.first_name, user?.last_name].filter(Boolean).join(" ") || "Member"}</strong>
              </h1>
              <p className="text-center w-[450px] text-[#555555] text-[14px] ">
                Your personal SEGMA space is here to enjoy. Whether you’re
                adding a new favourite watch, or tracking your existing orders,
                each feature is designed especially for you.
              </p>
            </div>
          </div>
        </>
      )}
    </ProfileLayout>
  );
};

export default Profile;
