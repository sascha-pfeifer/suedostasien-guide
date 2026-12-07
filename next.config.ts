import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // WordPress-URLs enden auf "/". Für 1:1-URL-Erhalt bleibt das so.
  trailingSlash: true,
  // Den automatischen Slash-Redirect übernimmt src/proxy.ts selbst, damit
  // Spam-URLs direkt 410 bekommen statt erst einen 308 auf "…/".
  skipTrailingSlashRedirect: true,
  poweredByHeader: false,
  images: {
    remotePatterns: [{ protocol: 'https', hostname: 'cdn.sanity.io' }],
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        ],
      },
    ]
  },
}

export default nextConfig
