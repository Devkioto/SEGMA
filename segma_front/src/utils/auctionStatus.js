import { useEffect, useState } from "react";

/** Current time, refreshed every `intervalMs`. */
export function useNow(intervalMs = 30000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

/** "2d 05h 12m", "05h 12m", "12m" — or with seconds: "05h 12m 09s", "12m 09s" */
export function formatDuration(ms, withSeconds = false) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (n) => String(n).padStart(2, "0");

  if (days > 0) return `${days}d ${pad(hours)}h ${pad(minutes)}m`;
  if (hours > 0) return `${pad(hours)}h ${pad(minutes)}m${withSeconds ? ` ${pad(seconds)}s` : ""}`;
  return withSeconds ? `${minutes}m ${pad(seconds)}s` : `${minutes}m`;
}

/**
 * Where an auction is in its life, from its dates and stream status.
 * -> { state: "live" | "upcoming" | "ended", msLeft, msUntilStart }
 */
export function getAuctionState(auction, now = Date.now()) {
  const endsAt = auction?.ends_at ? new Date(auction.ends_at).getTime() : null;
  const startAt = auction?.start_at ? new Date(auction.start_at).getTime() : null;

  if (auction?.stream_status === "ended" || (endsAt !== null && endsAt <= now)) {
    return { state: "ended", msLeft: 0, msUntilStart: 0 };
  }
  if (auction?.stream_status === "scheduled" && startAt !== null && startAt > now) {
    return { state: "upcoming", msLeft: endsAt !== null ? endsAt - now : null, msUntilStart: startAt - now };
  }
  if (auction?.stream_status === "scheduled") {
    // Scheduled but no future start date: not started yet
    return { state: "upcoming", msLeft: endsAt !== null ? endsAt - now : null, msUntilStart: null };
  }
  return { state: "live", msLeft: endsAt !== null ? endsAt - now : null, msUntilStart: 0 };
}

export const STATUS_LABELS = { live: "Live", upcoming: "Upcoming", ended: "Ended" };
