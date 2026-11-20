import React from "react";
import ProfileLayout from "./ProfileLayout";
import { useDashboard } from "../../hooks/useDashboard";
import Loading from "../Loading";
import Watch from "../Watch";
import { Link } from "react-router-dom";
function ProfileFavorites(props) {
  const backgroundimg = "/Profile_img/ProfileBackground.webp";
  const { myFavorite, loading, error } = useDashboard();

  return (
    <ProfileLayout>
      <div className="h-full ">
        <div
          className="h-[80px] w-full flex items-center justify-center bg-no-repeat bg-center bg-cover"
          style={{ backgroundImage: `url(${backgroundimg})` }}>
          <div className="text-center">
            <h1 className="text-center uppercase text-[#555555]   text-[24px] tracking-[1.2px] leading-[39.99px] ">
              My favourites
            </h1>
            <p className="text-center w-full max-w-[450px] px-4 text-[#555555] text-[18px]">
              here you can find your favourite watches
            </p>
          </div>
        </div>
        {loading ? (
          <Loading />
        ) : error ? (
          <div className="w-full h-full flex flex-col items-center justify-center text-gray-400 py-16">
            <p className="font-medium">Could not load your favourites.</p>
            <p className="text-sm mt-1">Please try again later.</p>
          </div>
        ) : myFavorite.length > 0 ? (
          <Watch WatchList={myFavorite} />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-[#6B7280]">
            <p className="md:text-xl font-semibold">
              You don't have any favourite watch{" "}
            </p>
            <Link
              to="/catalogue"
              className="mt-4 text-[#C40D2E] underline hover:opacity-80">
              add watches to your favourite list
            </Link>
          </div>
        )}
      </div>
    </ProfileLayout>
  );
}

export default ProfileFavorites;
