import { useCallback, useEffect, useState } from "react";
import { getAdminActivity } from "../../services/adminApi";
import { downloadAdminCsv } from "../../utils/adminCsv";
import AdminPagination from "./AdminPagination";

const actionLabels = {
  "watch.created": "Watch created",
  "watch.updated": "Watch updated",
  "watch.deleted": "Watch deleted",
  "order.fulfillment_updated": "Order fulfillment updated",
  "post.deleted": "Post deleted",
  "comment.deleted": "Comment deleted",
};

const getErrorMessage = (error) =>
  error.response?.data?.message ||
  error.response?.data?.error ||
  error.message ||
  "Unable to load admin activity.";

function AdminActivityLog() {
  const [activities, setActivities] = useState([]);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [action, setAction] = useState("");
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  const loadActivities = useCallback(async () => {
    setLoading(true);
    setErrorMessage("");
    try {
      const response = await getAdminActivity(page, { search, action });
      const payload = response.data;
      if (!Array.isArray(payload?.data)) {
        throw new Error("The activity response was invalid.");
      }
      setActivities(payload.data);
      setLastPage(payload.last_page ?? 1);
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [action, page, search]);

  useEffect(() => {
    loadActivities();
  }, [loadActivities]);

  const handleSearch = (event) => {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const handleActionChange = (event) => {
    setAction(event.target.value);
    setPage(1);
  };

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-2xl font-bold text-gray-800">Admin activity</h2>
        <p className="mt-1 text-sm text-gray-500">
          Review watch edits, fulfillment changes, and community moderation actions.
        </p>
      </div>

      <form onSubmit={handleSearch} className="flex flex-col gap-3 sm:flex-row">
        <input
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          placeholder="Search activity..."
          className="min-w-0 flex-1 rounded border border-gray-300 p-3"
        />
        <select
          value={action}
          onChange={handleActionChange}
          className="rounded border border-gray-300 p-3"
          aria-label="Filter by activity type"
        >
          <option value="">All activity</option>
          {Object.entries(actionLabels).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
        <button className="rounded bg-[#C40D2E] px-5 py-3 font-semibold text-white">
          Search
        </button>
        <button
          type="button"
          onClick={() =>
            downloadAdminCsv("admin-activity-page.csv", [
              { label: "When", value: (activity) => activity.created_at },
              { label: "Admin", value: (activity) => activity.actor?.email },
              { label: "Action", value: (activity) => activity.action },
              { label: "Details", value: (activity) => activity.description },
            ], activities)
          }
          disabled={!activities.length}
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

      {loading ? (
        <p className="rounded-xl bg-white p-6 text-gray-600">Loading activity...</p>
      ) : activities.length === 0 ? (
        <p className="rounded-xl bg-white p-6 text-gray-600">No activity found.</p>
      ) : (
        <div className="overflow-x-auto rounded-xl bg-white shadow">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-100 text-gray-700">
              <tr>
                <th className="px-4 py-3">When</th>
                <th className="px-4 py-3">Admin</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {activities.map((activity) => (
                <tr key={activity.id}>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-500">
                    {new Date(activity.created_at).toLocaleString()}
                  </td>
                  <td className="px-4 py-3">
                    {[
                      activity.actor?.first_name,
                      activity.actor?.last_name,
                    ].filter(Boolean).join(" ") || activity.actor?.email || "Admin"}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    {actionLabels[activity.action] ?? activity.action}
                  </td>
                  <td className="px-4 py-3">{activity.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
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

export default AdminActivityLog;
