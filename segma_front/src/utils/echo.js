import Echo from "laravel-echo";
import Pusher from "pusher-js";
import api from "../services/api";
import { validateEnvironment } from "./envValidator";

// Validate environment variables
const env = validateEnvironment();

window.Pusher = Pusher;

const echo = new Echo({
  broadcaster: "pusher",
  key: env.pusherKey,
  cluster: env.pusherCluster,
  wsHost: env.pusherHost,
  wsPort: 80,
  wssPort: 443,
  forceTLS: true,
  disableStats: true,
  enabledTransports: ["ws", "wss"],
  withCredentials: true,
  authEndpoint: `${env.apiUrl}/broadcasting/auth`,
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
