/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  basePath: '/games',
  images: { unoptimized: true },
  async redirects() {
    return [
      // Bare deployment URLs (outside the basePath)
      { source: '/', destination: '/games', permanent: false, basePath: false },
      { source: '/join', destination: '/games/bingo/join', permanent: false, basePath: false },
      { source: '/card', destination: '/games/bingo/card', permanent: false, basePath: false },
      { source: '/leaderboard', destination: '/games/bingo/leaderboard', permanent: false, basePath: false },
      { source: '/admin', destination: '/games/bingo/admin', permanent: false, basePath: false },
      // Legacy short URLs under /games (basePath is prefixed automatically)
      { source: '/join', destination: '/bingo/join', permanent: false },
      { source: '/card', destination: '/bingo/card', permanent: false },
      { source: '/leaderboard', destination: '/bingo/leaderboard', permanent: false },
      { source: '/admin', destination: '/bingo/admin', permanent: false },
    ];
  },
};

module.exports = nextConfig;
