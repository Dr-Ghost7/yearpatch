import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "YearPatch — Hand-Crafted Year Journal",
    short_name: "YearPatch",
    description:
      "A private, hand-crafted bullet journal in pixels with scribble coloring, layered trackers, and local IndexedDB storage.",
    start_url: "/",
    display: "standalone",
    background_color: "#FAF5EA",
    theme_color: "#FAF5EA",
    orientation: "portrait",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
