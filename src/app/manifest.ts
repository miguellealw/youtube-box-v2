import type { MetadataRoute } from "next"

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "YouTube Box",
    short_name: "YouTube Box",
    description:
      "Watch YouTube with intention: your subscriptions in feeds you design, without the algorithm",
    id: "/",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#f9fafd",
    theme_color: "#f9fafd",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  }
}
