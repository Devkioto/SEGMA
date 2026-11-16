# Local OBS streaming

This setup uses MediaMTX for local development on one Windows PC. RTMP and HLS
bind to `127.0.0.1`; do not expose these ports to the internet or use this
configuration for public production streaming.

The HLS playlist URL contains the OBS stream key. Loopback-only binding limits
access to this PC. A production deployment must separate the publishing
credential from the public playback URL.

## 1. Install and start MediaMTX

Run the installer from PowerShell at the repository root. It downloads the
official Windows x64 release and verifies its SHA-256 before extracting it:

```powershell
.\stream_server\setup-mediamtx.ps1
```

Then start the server:

```powershell
.\stream_server\start-mediamtx.ps1
```

Leave that PowerShell window open while streaming. Press **Ctrl+C** in it to
stop the server. RTMP listens on `127.0.0.1:1935`; HLS listens on
`http://127.0.0.1:8080`.

## 2. Create an auction and configure OBS

1. In the admin dashboard, open **Auctions** and create an auction.
2. Keep the OBS setup displayed by the dashboard private.
3. In OBS, open **Settings → Stream**, choose **Custom**, and enter:
   - **Server:** the RTMP URL shown in the dashboard
   - **Stream Key:** the key shown in the dashboard
4. Click **Start Streaming** in OBS and wait for the preview to begin.
5. Return to the admin dashboard and click **Mark auction live**.
6. Open the auction stream page to verify the HLS playback.

Use the stream key only for the matching auction. The key is returned to the
admin when the auction is created; save it at that point.
