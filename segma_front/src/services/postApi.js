import api from "./api";

export const getGalleryPosts = () => api.get("/api/posts");
export const addPost = (formData) => {
    // Create a new axios instance with the correct headers for file upload
    return api.post("/api/posts", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      }
    });
  };
export const deletePost = (id) => api.delete(`/api/posts/${id}`);
export const userPosts = () => api.get("/api/user/posts");
export const getUserPosts = (userId) => api.get(`/api/users/${userId}/posts`);
export const likePost = (postId) => api.post(`/api/posts/${postId}/like`);
