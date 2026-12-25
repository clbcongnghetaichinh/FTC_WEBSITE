import { generateSafelist, nativeTailwindWorks, watchSafelist } from "./scripts/tailwind-safelist.mjs"

// Where Windows blocks Tailwind's native engine, give its WASM fallback the class names
// directly (see scripts/tailwind-safelist.mjs). Does nothing where the native engine works.
if (!nativeTailwindWorks()) {
  const n = generateSafelist()
  console.log(`[tailwind-safelist] native Tailwind engine blocked; using WASM with ${n} class names`)
  if (process.argv.includes("dev")) watchSafelist()
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  // Addresses of the previous site, so links already shared keep working. Temporary redirects:
  // any of these pages can come back later.
  async redirects() {
    return [
      // Thông tin and Cơ cấu are merged into Về FTC.
      { source: "/thong-tin", destination: "/ve-ftc", permanent: false },
      { source: "/co-cau", destination: "/ve-ftc#cay-gia-pha", permanent: false },
      { source: "/attacker", destination: "/hoat-dong", permanent: false },
      { source: "/ung-tuyen/form", destination: "/ung-tuyen", permanent: false },
      { source: "/admin/:path*", destination: "/quan-tri", permanent: false },
      // Forum and chatbot are not part of the redesign; their files are kept but the pages are closed.
      { source: "/dien-dan/:path*", destination: "/", permanent: false },
      { source: "/forum/:path*", destination: "/", permanent: false },
      { source: "/chatbot", destination: "/", permanent: false },
      // The forum's server routes would still write to the club's Notion and Google Sheet.
      { source: "/api/forum/:path*", destination: "/", permanent: false },
    ]
  },
}

export default nextConfig
