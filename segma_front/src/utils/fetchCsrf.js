import api from "../services/api";

const fetchCsrf = async () => {
  try {
    await api.get("/sanctum/csrf-cookie");
    console.log("CSRF cookie set successfully.");
  } catch (error) {
    console.error("Error setting CSRF cookie:", error);
  }
};

export default fetchCsrf;
