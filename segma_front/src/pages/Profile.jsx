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
            className="min-h-[280px] w-full flex items-center justify-center bg-no-repeat bg-center bg-cover px-5 py-10"
            style={{ backgroundImage: `url(${backgroundimg})` }}>
            <div className="text-center w-full max-w-[450px] min-w-0">
              <p className="uppercase text-[#555555] text-[12px] md:text-[14px] tracking-[0.2em]">My SEGMA</p>
              <h1 className="text-center uppercase text-[#555555] mt-1 mb-4 md:mb-[25px] text-[20px] sm:text-[24px] md:text-[30px] tracking-[1.2px] leading-tight md:leading-[39.99px] break-words">
                <strong>WELCOME {user?.full_name || [user?.first_name, user?.last_name].filter(Boolean).join(" ") || "Member"}</strong>
              </h1>
              <p className="text-center w-full text-[#555555] text-[13px] md:text-[14px] leading-relaxed">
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
