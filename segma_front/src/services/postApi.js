import api from "./api";

export const getGalleryPosts = (page = 1, limit = 10) => api.get(`/api/posts?page=${page}&limit=${limit}`);
export const getGalleryPostsAll = () => api.get("/api/posts");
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
export const addComment = (postId, comment, parentId = null) =>
  api.post(`/api/posts/${postId}/comments`, { comment, ...(parentId ? { parent_id: parentId } : {}) });
export const deleteComment = (postId, commentId) => api.delete(`/api/posts/${postId}/comments/${commentId}`);
export const updateComment = (postId, commentId, comment) => api.put(`/api/posts/${postId}/comments/${commentId}`, { comment: comment });
