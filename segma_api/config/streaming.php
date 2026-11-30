<?php

return [
    'rtmp_ingest_url' => env('RTMP_INGEST_URL', 'rtmp://127.0.0.1:1935/live'),
    'hls_base_url' => env('HLS_BASE_URL', 'http://127.0.0.1:8080/live'),

    // MediaMTX publish credentials (the "obs" user in mediamtx.yml). Only shown
    // to admins in the auction panel so the full OBS stream key can be copied.
    'publish_user' => env('MEDIAMTX_PUBLISH_USER'),
    'publish_pass' => env('MEDIAMTX_PUBLISH_PASS'),
];
