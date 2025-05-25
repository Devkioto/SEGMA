import Echo from "laravel-echo";
import Pusher from "pusher-js";
import api from "../services/api";

window.Pusher = Pusher;

const echo = new Echo({
  broadcaster: "pusher",
  key: import.meta.env.VITE_PUSHER_APP_KEY,
  cluster: import.meta.env.VITE_PUSHER_APP_CLUSTER,
  wsHost: import.meta.env.VITE_PUSHER_HOST,
  wsPort: 6001,
  forceTLS: false,
  disableStats: true,
  enabledTransports: ["ws", "wss"],
  withCredentials: true,
  authEndpoint: `${import.meta.env.VITE_API_URL}/broadcasting/auth`,
  authorizer: (channel, options) => {
    return {
      authorize: (socketId, callback) => {
        api
          .post(
            options.authEndpoint,
            {
              socket_id: socketId,
              channel_name: channel.name,
            },
            {
              withCredentials: true,
            }
          )
          .then((response) => {
            callback(false, response.data);
          })
          .catch((error) => {
            callback(true, error);
          });
      },
    };
  },
});

export default echo;
