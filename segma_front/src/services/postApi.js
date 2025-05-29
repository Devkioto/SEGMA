import api from "./api";

export const getGalleryPosts = () => api.get("/api/posts");
