import api from "./api";
export const addComment = (postId, comment) => api.post(`/api/posts/${postId}/comments`, comment);
export const deleteComment = (postId, commentId) => api.delete(`/api/posts/${postId}/comments/${commentId}`);