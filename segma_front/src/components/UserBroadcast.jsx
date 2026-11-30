/**
 * UserBroadcast
 *
 * Mounts once when a user is logged in. Subscribes to the private
 * `user.{id}` Pusher channel and dispatches real-time notifications
 * into Redux so the NotificationBell updates instantly.
 */
import { useEffect } from "react";
import { useDispatch } from "react-redux";
import { useSelector } from "react-redux";
import echo from "../utils/echo";
import { addNotification } from "../features/notifications/notificationSlice";
import { setUser } from "../features/user/userSlice";
import { showToast } from "../utils/toast";
import { notificationIcon } from "../utils/notifications";

// Pop-up toast per type. Types the user turned off never arrive (the server
// does not create them). order_updated replaces the old "shipped"/"delivered"
// keys, which never matched a real notification type.
const TOAST_TYPES = Object.fromEntries(
  ["outbid", "auction_won", "auction_result", "order_updated", "pro_activated", "comment_reply", "post_comment", "post_like"]
    .map((type) => [type, { icon: notificationIcon(type) }])
);

export default function UserBroadcast() {
  const dispatch = useDispatch();
  const user = useSelector((s) => s.user.user);

  useEffect(() => {
    if (!user?.id) return undefined;

    const channelName = `user.${user.id}`;
    const channel = echo.private(channelName);

    // Real-time notification
    channel.listen(".NotificationSent", (payload) => {
      dispatch(addNotification(payload));
      const toastCfg = TOAST_TYPES[payload.type];
      if (toastCfg) {
        showToast({
          icon: toastCfg.icon,
          title: payload.title,
          message: payload.message,
        });
      }
    });

    return () => {
      echo.leave(channelName);
    };
  }, [user?.id, dispatch]);

  // If the backend confirmed pro membership via the notification flow,
  // keep the local Redux user in sync.
  const proNotification = useSelector((s) =>
    s.notifications.items.find(
      (n) => n.type === "pro_activated" && !n.read_at
    )
  );
  useEffect(() => {
    if (proNotification && user && !user.is_pro) {
      dispatch(setUser({ ...user, is_pro: true }));
    }
  }, [proNotification, user, dispatch]);

  return null;
}
