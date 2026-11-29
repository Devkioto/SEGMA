import { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import ProfileLayout from "./ProfileLayout";
import {
  deleteNotification,
  getNotificationHistory,
  getNotificationPreferences,
  markAllNotificationsRead,
  markNotificationRead,
  updateNotificationPreferences,
} from "../../services/notificationsApi";
import { fetchNotifications } from "../../features/notifications/notificationSlice";
import { notificationIcon, notificationRoute, timeAgo } from "../../utils/notifications";

const errorText = (error, fallback) =>
  error?.response?.data?.message || error?.message || fallback;

/** Small on/off switch */
function Toggle({ checked, disabled, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
        checked ? "bg-[#C40D2E]" : "bg-gray-300"
      }`}>
      {/* Knob: anchored at the left (2px inset), slides 20px when on.
          Track 44px = 2px + 20px knob + 20px travel + 2px. */}
      <span
        aria-hidden="true"
        className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 ${
          checked ? "translate-x-5" : "translate-x-0"
        }`}
      />
    </button>
  );
}

function ProfileNotifications() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  // History
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);
  const [status, setStatus] = useState(""); // "" | "unread"
  const [type, setType] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");

  // Settings
  const [prefs, setPrefs] = useState([]);
  const [savingKey, setSavingKey] = useState(null);
  const [prefsMessage, setPrefsMessage] = useState("");

  // Refresh the header bell after changes made here
  const syncBell = useCallback(() => dispatch(fetchNotifications()), [dispatch]);

  const loadPage = useCallback(
    async (pageToLoad, append) => {
      const response = await getNotificationHistory({ page: pageToLoad, status, type });
      const data = response.data ?? {};
      setItems((current) => (append ? [...current, ...(data.notifications ?? [])] : data.notifications ?? []));
      setPage(data.current_page ?? pageToLoad);
      setLastPage(data.last_page ?? 1);
      setTotal(data.total ?? 0);
      setUnreadCount(data.unread_count ?? 0);
    },
    [status, type]
  );

  // (Re)load when the filters change
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    loadPage(1, false)
      .catch((e) => active && setError(errorText(e, "Could not load your notifications.")))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [loadPage]);

  useEffect(() => {
    getNotificationPreferences()
      .then((res) => setPrefs(res.data?.types ?? []))
      .catch(() => setPrefsMessage("Could not load your notification settings."));
  }, []);

  const handleLoadMore = async () => {
    setLoadingMore(true);
    try {
      await loadPage(page + 1, true);
    } catch (e) {
      setError(errorText(e, "Could not load more notifications."));
    } finally {
      setLoadingMore(false);
    }
  };

  const markReadLocally = (id) => {
    setItems((current) =>
      status === "unread"
        ? current.filter((n) => n.id !== id)
        : current.map((n) => (n.id === id ? { ...n, read_at: new Date().toISOString() } : n))
    );
    setUnreadCount((c) => Math.max(0, c - 1));
  };

  const handleOpen = async (notification) => {
    if (!notification.read_at) {
      markReadLocally(notification.id);
      markNotificationRead(notification.id).then(syncBell).catch(() => {});
    }
    const route = notificationRoute(notification);
    if (route) navigate(route);
  };

  const handleMarkRead = async (notification) => {
    markReadLocally(notification.id);
    try {
      await markNotificationRead(notification.id);
      syncBell();
    } catch (e) {
      setError(errorText(e, "Could not mark it as read."));
    }
  };

  const handleMarkAll = async () => {
    try {
      await markAllNotificationsRead();
      setItems((current) =>
        status === "unread" ? [] : current.map((n) => ({ ...n, read_at: n.read_at ?? new Date().toISOString() }))
      );
      setUnreadCount(0);
      syncBell();
    } catch (e) {
      setError(errorText(e, "Could not mark all as read."));
    }
  };

  const handleDelete = async (notification) => {
    const previous = items;
    setItems((current) => current.filter((n) => n.id !== notification.id));
    setTotal((t) => Math.max(0, t - 1));
    if (!notification.read_at) setUnreadCount((c) => Math.max(0, c - 1));
    try {
      await deleteNotification(notification.id);
      syncBell();
    } catch (e) {
      setItems(previous);
      setError(errorText(e, "Could not delete the notification."));
    }
  };

  const handleToggle = async (key, enabled) => {
    const previous = prefs;
    setPrefs((current) => current.map((p) => (p.key === key ? { ...p, enabled } : p)));
    setSavingKey(key);
    setPrefsMessage("");
    try {
      const res = await updateNotificationPreferences({ [key]: enabled });
      setPrefs(res.data?.types ?? previous);
      const label = previous.find((p) => p.key === key)?.label ?? "Notification";
      setPrefsMessage(`${label}: ${enabled ? "on" : "off"}.`);
    } catch (e) {
      setPrefs(previous);
      setPrefsMessage(errorText(e, "Could not save your settings."));
    } finally {
      setSavingKey(null);
    }
  };

  const groups = useMemo(() => {
    const byGroup = {};
    prefs.forEach((p) => {
      (byGroup[p.group] ??= []).push(p);
    });
    return Object.entries(byGroup);
  }, [prefs]);

  return (
    <ProfileLayout>
      <div className="mx-auto w-full max-w-5xl px-4 py-8 md:px-8">
        <div className="mb-6">
          <p className="text-[12px] uppercase tracking-[0.2em] text-gray-500">My SEGMA</p>
          <h1 className="text-2xl font-semibold uppercase tracking-[0.1em] text-[#555555] md:text-3xl">Notifications</h1>
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
          {/* History */}
          <section className="rounded-xl bg-white shadow-sm ring-1 ring-black/5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 p-4">
              <div className="flex rounded-lg bg-gray-100 p-1 text-sm">
                {[
                  { value: "", label: "All" },
                  { value: "unread", label: `Unread${unreadCount ? ` (${unreadCount})` : ""}` },
                ].map((tab) => (
                  <button
                    key={tab.value || "all"}
                    type="button"
                    onClick={() => setStatus(tab.value)}
                    aria-pressed={status === tab.value}
                    className={`rounded-md px-3 py-1.5 font-medium transition-colors ${
                      status === tab.value ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-800"
                    }`}>
                    {tab.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-3">
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  aria-label="Filter by type"
                  className="rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm">
                  <option value="">All types</option>
                  {prefs.map((p) => (
                    <option key={p.key} value={p.key}>{p.label}</option>
                  ))}
                </select>
                {unreadCount > 0 && (
                  <button type="button" onClick={handleMarkAll} className="text-sm font-medium text-[#C40D2E] hover:underline">
                    Mark all read
                  </button>
                )}
              </div>
            </div>

            {error && <p role="alert" className="m-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

            {loading ? (
              <div className="flex justify-center py-16">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#C40D2E] border-t-transparent" />
              </div>
            ) : items.length === 0 ? (
              <div className="py-16 text-center">
                <p className="text-3xl">🔔</p>
                <p className="mt-2 font-medium text-gray-700">
                  {status === "unread" ? "You're all caught up" : "No notifications yet"}
                </p>
                <p className="mt-1 text-sm text-gray-500">
                  {type ? "Nothing of this type." : "Activity on your posts, bids and orders will show up here."}
                </p>
              </div>
            ) : (
              <>
                <ul className="divide-y divide-gray-50">
                  {items.map((n) => (
                    <li key={n.id} className={`group flex items-start gap-3 px-4 py-3 ${!n.read_at ? "bg-red-50/40" : ""}`}>
                      <button
                        type="button"
                        onClick={() => handleOpen(n)}
                        className="flex min-w-0 flex-1 items-start gap-3 text-left">
                        <span className="relative mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gray-100">
                          {notificationIcon(n.type)}
                          {!n.read_at && (
                            <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#C40D2E]" />
                          )}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className={`block text-sm leading-snug ${!n.read_at ? "font-semibold text-gray-900" : "font-medium text-gray-700"}`}>
                            {n.title}
                          </span>
                          <span className="mt-0.5 block text-sm leading-snug text-gray-500">{n.message}</span>
                          <span className="mt-1 block text-xs text-gray-400">{timeAgo(n.created_at)}</span>
                        </span>
                      </button>
                      <div className="flex shrink-0 items-center gap-1 opacity-100 md:opacity-0 md:transition-opacity md:group-hover:opacity-100 md:focus-within:opacity-100">
                        {!n.read_at && (
                          <button
                            type="button"
                            onClick={() => handleMarkRead(n)}
                            title="Mark as read"
                            aria-label="Mark as read"
                            className="rounded-md p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700">
                            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                            </svg>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDelete(n)}
                          title="Delete"
                          aria-label="Delete notification"
                          className="rounded-md p-1.5 text-gray-400 hover:bg-red-50 hover:text-[#C40D2E]">
                          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
                <div className="flex items-center justify-between border-t border-gray-100 p-4 text-sm text-gray-500">
                  <span>
                    Showing {items.length} of {total}
                  </span>
                  {page < lastPage && (
                    <button
                      type="button"
                      onClick={handleLoadMore}
                      disabled={loadingMore}
                      className="rounded-md border border-gray-300 px-4 py-1.5 font-medium text-gray-700 hover:border-[#C40D2E] hover:text-[#C40D2E] disabled:opacity-50">
                      {loadingMore ? "Loading…" : "Load more"}
                    </button>
                  )}
                </div>
              </>
            )}
          </section>

          {/* Settings */}
          <aside className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-black/5 lg:sticky lg:top-20">
            <h2 className="text-lg font-semibold text-gray-900">Notification settings</h2>
            <p className="mt-1 text-sm text-gray-500">
              Choose what you want to be notified about. Turned-off notifications are not sent at all.
            </p>
            {prefsMessage && <p role="status" className="mt-3 rounded-md bg-gray-50 p-2 text-xs text-gray-600">{prefsMessage}</p>}
            <div className="mt-4 space-y-5">
              {groups.map(([group, types]) => (
                <div key={group}>
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.15em] text-gray-400">{group}</p>
                  <ul className="space-y-3">
                    {types.map((p) => (
                      <li key={p.key} className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="flex items-center gap-1.5 text-sm font-medium text-gray-800">
                            <span aria-hidden="true">{notificationIcon(p.key)}</span>
                            {p.label}
                          </p>
                          <p className="text-xs text-gray-500">{p.description}</p>
                        </div>
                        {p.essential ? (
                          <span className="mt-0.5 shrink-0 rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-gray-500" title="Important account notifications can't be turned off">
                            Always on
                          </span>
                        ) : (
                          <Toggle
                            checked={p.enabled}
                            disabled={savingKey === p.key}
                            onChange={(value) => handleToggle(p.key, value)}
                            label={p.label}
                          />
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </aside>
        </div>
      </div>
    </ProfileLayout>
  );
}

export default ProfileNotifications;
