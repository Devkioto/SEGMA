/**
 * UserBroadcast
 *
 * Mounts once when a user is logged in. Subscribes to the private
 * `user.{id}` Pusher channel and dispatches real-time notifications
 * into Redux so the NotificationBell updates instantly.
 */
import { useEffect, useRef } from "react";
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
  ["outbid", "auction_won", "auction_result", "order_updated", "pro_activated", "pro_revoked", "comment_reply", "post_comment", "post_like"]
    .map((type) => [type, { icon: notificationIcon(type) }])
);

export default function UserBroadcast() {
  const dispatch = useDispatch();
  const user = useSelector((s) => s.user.user);
  const userRef = useRef(user);
  userRef.current = user;

  useEffect(() => {
    if (!user?.id) return undefined;

    const channelName = `user.${user.id}`;
    const channel = echo.private(channelName);

    // Real-time notification
    channel.listen(".NotificationSent", (payload) => {
      dispatch(addNotification(payload));
      // An admin gave or removed PRO: update the account right away (bidding, chat)
      if (payload.type === "pro_activated" || payload.type === "pro_revoked") {
        const current = userRef.current;
        if (current) dispatch(setUser({ ...current, is_pro: payload.type === "pro_activated" }));
      }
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

  return null;
}
