import Hls from "hls.js";
import { useRef, useEffect, useState } from "react";

function AuctionStream({ streamUrl }) {
  const videoRef = useRef(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let hls;

    // ✅ Store the error handler so we can remove it later
    const nativeErrorHandler = () => {
      setError("Failed to load native HLS stream");
    };

    const initPlayer = () => {
      if (Hls.isSupported()) {
        hls = new Hls({
          enableWorker: true,
          lowLatencyMode: true,
          xhrSetup: (xhr) => {
            xhr.withCredentials = false;
          },
        });

        hls.on(Hls.Events.MEDIA_ATTACHED, () => {
          hls.loadSource(streamUrl);
        });

        hls.on(Hls.Events.ERROR, (event, data) => {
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

        hls.attachMedia(video);
      }
      // ✅ Add with a named handler
      else if (video.canPlayType("application/vnd.apple.mpegurl")) {
        video.src = streamUrl;
        video.addEventListener("error", nativeErrorHandler);
      } else {
        setError("HLS is not supported in your browser");
      }
    };

    initPlayer();

    return () => {
      if (hls) {
        hls.destroy();
      }
      if (video) {
        // ✅ Remove it correctly
        video.removeEventListener("error", nativeErrorHandler);
        video.src = "";
      }
    };
  }, [streamUrl]);

  return (
    <div className="relative aspect-video w-full h-full bg-black">
      <video
        ref={videoRef}
        controls
        autoPlay
        playsInline
        className="w-full h-full"
      />
      {error && (
        <div className="absolute inset-0 flex items-center justify-center text-white bg-red-500/80">
          {error}
        </div>
      )}
    </div>
  );
}

export default AuctionStream;
