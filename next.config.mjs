/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",

  // Keep heavy native/server deps out of the dev bundle graph
  serverExternalPackages: [
    "neo4j-driver",
    "pg",
    "bullmq",
    "@qdrant/js-client-rest",
  ],

  experimental: {
    // Faster dev rebuilds + smaller graphs for icon/markdown-heavy imports
    optimizePackageImports: [
      "lucide-react",
      "react-markdown",
      "codemirror",
      "@codemirror/lang-markdown",
      "@codemirror/autocomplete",
    ],
    turbopackFileSystemCacheForDev: true,
  },

  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
          {
            key: "Content-Type",
            value: "application/javascript; charset=utf-8",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
