import { useEffect } from "react";

const SITE = "SEGMA";
const DEFAULT_DESC =
  "SEGMA — Discover and bid on the world's finest luxury timepieces. Exclusive collections, live auctions, and certified watches.";

export default function PageMeta({ title, description, image }) {
  useEffect(() => {
    document.title = title ? `${title} | ${SITE}` : SITE;

    const set = (attr, name, content) => {
      let el = document.querySelector(`meta[${attr}="${name}"]`);
      if (!el) {
        el = document.createElement("meta");
        el.setAttribute(attr, name);
        document.head.appendChild(el);
      }
      el.setAttribute("content", content);
    };

    const desc = description || DEFAULT_DESC;
    set("name", "description", desc);
    set("property", "og:title", document.title);
    set("property", "og:description", desc);
    set("property", "og:type", "website");
    set("name", "twitter:card", "summary_large_image");
    set("name", "twitter:title", document.title);
    set("name", "twitter:description", desc);
    if (image) {
      set("property", "og:image", image);
      set("name", "twitter:image", image);
    }

    return () => {
      document.title = SITE;
    };
  }, [title, description, image]);

  return null;
}
