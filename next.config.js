/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: { unoptimized: true },
  async redirects() {
    return [
      { source: '/', destination: '/games', permanent: false },
      { source: '/join', destination: '/games/bingo/join', permanent: false },
      { source: '/card', destination: '/games/bingo/card', permanent: false },
      { source: '/leaderboard', destination: '/games/bingo/leaderboard', permanent: false },
      { source: '/admin', destination: '/games/bingo/admin', permanent: false },
      { source: '/games/join', destination: '/games/bingo/join', permanent: false },
      { source: '/games/card', destination: '/games/bingo/card', permanent: false },
      { source: '/games/leaderboard', destination: '/games/bingo/leaderboard', permanent: false },
      { source: '/games/admin', destination: '/games/bingo/admin', permanent: false },
    ];
  },
};

module.exports = nextConfig;
