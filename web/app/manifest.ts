import type { MetadataRoute } from "next";

// Gives Android's "Add to Home screen" the same icon as the mobile app.
// Without a manifest, Chrome used the transparent logo on white, where only
// the gold triangle was visible. `display: "browser"` keeps the shortcut
// opening in the browser, as it did before.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "BigMarkt",
    short_name: "BigMarkt",
    // Without this the icon opens whichever page it was added from.
    start_url: "/dashboard",
    scope: "/",
    display: "browser",
    background_color: "#0A0A0A",
    theme_color: "#0A0A0A",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
