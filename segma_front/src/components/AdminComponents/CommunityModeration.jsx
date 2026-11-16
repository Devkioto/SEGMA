import { useEffect, useState } from "react";
import {
  deleteAdminComment,
  deleteAdminPost,
  getAdminPosts,
} from "../../services/adminApi";

const getErrorMessage = (error) =>
  error.response?.data?.message ||
  error.response?.data?.error ||
  error.message ||
  "Something went wrong.";

function CommunityModeration() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [deleting, setDeleting] = useState("");

  useEffect(() => {
    let active = true;
    getAdminPosts()
      .then((response) => {
        const postList = response.data?.data;
        if (!Array.isArray(postList)) {
          throw new Error("The community posts response was invalid.");
        }
        if (active) setPosts(postList);
      })
      .catch((error) => {
        if (active) setErrorMessage(getErrorMessage(error));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleDeletePost = async (post) => {
    if (!window.confirm(`Delete the post "${post.title}" and its comments?`)) return;
    setDeleting(`post-${post.id}`);
    setErrorMessage("");
    try {
      await deleteAdminPost(post.id);
      setPosts((current) => current.filter((entry) => entry.id !== post.id));
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setDeleting("");
    }
  };

  const handleDeleteComment = async (postId, commentId) => {
    if (!window.confirm("Delete this comment?")) return;
    setDeleting(`comment-${commentId}`);
    setErrorMessage("");
    try {
      await deleteAdminComment(postId, commentId);
      setPosts((current) =>
        current.map((post) =>
          post.id === postId
            ? { ...post, comments: post.comments.filter((comment) => comment.id !== commentId) }
            : post
        )
      );
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setDeleting("");
    }
  };

  if (loading) {
    return <p className="rounded-xl bg-white p-6 text-gray-600">Loading community posts...</p>;
  }

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-2xl font-bold text-gray-800">Community moderation</h2>
        <p className="mt-1 text-sm text-gray-500">
          Review recent posts and comments; removals are permanent.
        </p>
      </div>
      {errorMessage && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {errorMessage}
        </p>
      )}
      {posts.length === 0 ? (
        <p className="rounded-xl bg-white p-6 text-gray-600">No community posts found.</p>
      ) : (
        <div className="space-y-5">
          {posts.map((post) => (
            <article key={post.id} className="rounded-xl bg-white p-5 shadow">
              <div className="flex flex-col justify-between gap-3 sm:flex-row">
                <div>
                  <h3 className="font-semibold text-gray-900">{post.title}</h3>
                  <p className="text-sm text-gray-500">
                    By {post.user?.first_name ?? "Unknown user"} ·{" "}
                    {post.created_at ? new Date(post.created_at).toLocaleString() : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeletePost(post)}
                  disabled={deleting === `post-${post.id}`}
                  className="self-start rounded border border-red-300 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                >
                  {deleting === `post-${post.id}` ? "Deleting..." : "Delete post"}
                </button>
              </div>
              {post.watch_img_url && (
                <img
                  src={post.watch_img_url}
                  alt={post.title}
                  className="mt-4 max-h-72 w-full rounded-lg object-cover sm:w-auto"
                />
              )}
              <p className="mt-3 whitespace-pre-wrap text-sm text-gray-700">{post.description}</p>
              <div className="mt-4 space-y-3 border-t pt-4">
                <h4 className="text-sm font-semibold text-gray-700">
                  Comments ({post.comments?.length ?? 0})
                </h4>
                {(post.comments ?? []).map((comment) => (
                  <div key={comment.id} className="flex items-start justify-between gap-3 rounded bg-gray-50 p-3">
                    <div>
                      <p className="text-xs font-semibold text-gray-600">
                        {comment.user?.first_name ?? "Unknown user"}
                      </p>
                      <p className="whitespace-pre-wrap text-sm text-gray-800">{comment.comment}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteComment(post.id, comment.id)}
                      disabled={deleting === `comment-${comment.id}`}
                      className="shrink-0 text-xs font-medium text-red-700 hover:underline disabled:opacity-50"
                    >
                      Delete
                    </button>
                  </div>
                ))}
                {!post.comments?.length && <p className="text-sm text-gray-500">No comments.</p>}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default CommunityModeration;
