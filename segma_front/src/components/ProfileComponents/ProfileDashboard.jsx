import React from 'react';
import { useNavigate } from "react-router-dom";
import { useUser } from "../../hooks/useUser";
import { logout } from "../../services/authApi";
import Loading from "../Loading";
function ProfileDashboard(props) {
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
              {user?.is_pro && (
                <div className="mt-2 mb-2">
                  <span className="bg-gradient-to-r from-yellow-400 to-yellow-600 text-white px-4 py-1 rounded-full text-sm font-bold uppercase tracking-wider shadow-lg">
                    ⭐ PRO Member
                  </span>
                </div>
              )}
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
                  {user?.is_pro && (
                    <div className="mb-3 p-3 bg-gradient-to-r from-yellow-50 to-yellow-100 border-l-4 border-yellow-500 rounded">
                      <p className="text-sm font-semibold text-yellow-800 flex items-center">
                        <span className="mr-2">⭐</span>
                        PRO Membership Active
                      </p>
                    </div>
                  )}
                  <p>
                  </p>
                    <strong>Name:</strong> {user.first_name}
                  <p>
                    <strong>Email:</strong> {user.email}
                  </p>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    );
}

export default ProfileDashboard;