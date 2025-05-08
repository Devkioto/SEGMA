import React from "react";
import { useNavigate } from "react-router-dom";
import { useUser } from "../hooks/useUser";
import Layout from "../components/Layout";
import { logout } from "../services/authApi";
import Loading from "../components/Loading";

const Profile = () => {
  const { user, loading, removeUser } = useUser();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
      removeUser();
      navigate("/", { replace: true });
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  return (
    <Layout>
      <div>
        <h1 className="text-[36px] text-center text-[#C6002F] mt-18 tracking-[0.2em]">
          MY SEGMA
        </h1>
        <div className="flex flex-col items-center min-h-[100vh] bg-white font-sans pt-12">
          {loading ? (
            <Loading />
          ) : (
            <>
              <h1 className="text-[36px] text-[#C6002F] mt-18 tracking-[0.2em]">
                Profile
              </h1>
              <button
                type="button"
                onClick={handleLogout}
                className="bg-[#C6002F] text-white px-4 py-2 rounded hover:bg-[#a50026] transition duration-300">
                Logout
              </button>
              <div className="flex flex-col items-center mt-12 w-11/12 max-w-5xl">
                <div className="bg-white shadow-md rounded-lg p-6 w-full max-w-md">
                  <h2 className="text-xl font-semibold mb-4">
                    User Information
                  </h2>
                  <p>
                    <strong>Name:</strong> {user.first_name}
                  </p>
                  <p>
                    <strong>Email:</strong> {user.email}
                  </p>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default Profile;
