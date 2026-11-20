import { useState, useCallback } from "react";

const KEY = "segma_recently_viewed";
const MAX = 8;

function readStorage() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
}

export function useRecentlyViewed(currentId) {
  const [items, setItems] = useState(readStorage);

  const track = useCallback((watch) => {
    if (!watch?.id) return;
    setItems((prev) => {
      const filtered = prev.filter((w) => w.id !== watch.id);
      const updated = [
        {
          id: watch.id,
          title: watch.title,
          main_img: watch.main_img,
          price: watch.price,
        },
        ...filtered,
      ].slice(0, MAX);
      try {
        localStorage.setItem(KEY, JSON.stringify(updated));
      } catch {
        // storage quota exceeded — ignore
      }
      return updated;
    });
  }, []);

  // Exclude the watch currently being viewed
  const others = items.filter((w) => String(w.id) !== String(currentId));

  return { recentlyViewed: others, track };
}
