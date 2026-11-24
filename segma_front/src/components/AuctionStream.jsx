import Hls from "hls.js";
import { useRef, useEffect, useState } from "react";

function AuctionStream({ streamUrl }) {
  const videoRef = useRef(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !streamUrl) return;

    let hls;

    const nativeErrorHandler = () => {
      setError("Failed to load native HLS stream");
    };

    if (Hls.isSupported()) {
      hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
        liveSyncDurationCount: 3,
        liveMaxLatencyDurationCount: 10,
        manifestLoadingMaxRetry: 10,
        manifestLoadingRetryDelay: 2000,
        levelLoadingMaxRetry: 6,
        fragLoadingMaxRetry: 6,
      });

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        setLoading(false);
        video.play().catch(() => {});
      });

      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal) {
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              hls.startLoad();
              break;
            case Hls.ErrorTypes.MEDIA_ERROR:
              hls.recoverMediaError();
              break;
            default:
              setError("Failed to load stream");
              break;
          }
        }
      });

      hls.loadSource(streamUrl);
      hls.attachMedia(video);
    } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = streamUrl;
      video.addEventListener("error", nativeErrorHandler);
      video.addEventListener("loadedmetadata", () => setLoading(false), { once: true });
    } else {
      setError("HLS is not supported in your browser");
    }

    return () => {
      if (hls) hls.destroy();
      if (video) {
        video.removeEventListener("error", nativeErrorHandler);
        video.src = "";
      }
    };
  }, [streamUrl]);

  return (
    <div className="relative aspect-video w-full bg-black overflow-hidden">
      <video
        ref={videoRef}
        controls
        autoPlay
        playsInline
        muted
        className="absolute inset-0 w-full h-full object-contain"
      />
      {loading && !error && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-10 h-10 border-4 border-white/30 border-t-white rounded-full animate-spin" />
        </div>
      )}
      {error && (
        <div className="absolute inset-0 flex items-center justify-center text-white bg-red-500/80">
          {error}
        </div>
      )}
    </div>
  );
}

export default AuctionStream;
