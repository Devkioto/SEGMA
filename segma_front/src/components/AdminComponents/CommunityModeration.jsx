import { useEffect, useState } from "react";
import {
  deleteAdminComment,
  deleteAdminPost,
  getAdminPosts,
} from "../../services/adminApi";
import { downloadAdminCsv } from "../../utils/adminCsv";
import AdminPagination from "./AdminPagination";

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
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setErrorMessage("");
    getAdminPosts(page, { search })
      .then((response) => {
        const payload = response.data;
        if (!Array.isArray(payload?.data)) {
          throw new Error("The community posts response was invalid.");
        }
        if (active) {
          setPosts(payload.data);
          setLastPage(payload.last_page ?? 1);
        }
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
  }, [page, search]);

  const handleSearch = (event) => {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const handleDeletePost = async (post) => {
    if (!window.confirm(`Delete the post "${post.title}" and its comments?`)) return;
    setDeleting(`post-${post.id}`);
    setErrorMessage("");
    try {
      await deleteAdminPost(post.id);
      setPosts((current) => current.filter((entry) => entry.id !== post.id));
      if (posts.length === 1 && page > 1) setPage((current) => current - 1);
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
      <form onSubmit={handleSearch} className="flex flex-col gap-3 sm:flex-row">
        <input
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          placeholder="Search post title, text, or author..."
          className="min-w-0 flex-1 rounded border border-gray-300 p-3"
        />
        <button type="submit" className="rounded border px-4 py-2">
          Search
        </button>
        <button
          type="button"
          onClick={() =>
            downloadAdminCsv("community-posts-page.csv", [
              { label: "Post ID", value: (post) => post.id },
              { label: "Title", value: (post) => post.title },
              { label: "Author", value: (post) => post.user?.first_name },
              { label: "Created", value: (post) => post.created_at },
              { label: "Comments", value: (post) => post.comments?.length ?? 0 },
              { label: "Description", value: (post) => post.description },
            ], posts)
          }
          disabled={!posts.length}
          className="rounded border px-4 py-2 disabled:opacity-50"
        >
          Export this page
        </button>
      </form>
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
      <AdminPagination
        page={page}
        lastPage={lastPage}
        onPageChange={setPage}
        loading={loading}
      />
    </section>
  );
}

export default CommunityModeration;
