/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  experimental: {
    serverComponentsExternalPackages: ['whatsapp-web.js', 'puppeteer']
  },
  webpack: (config, { isServer }) => {
    if (isServer) {
      config.externals.push({
        'whatsapp-web.js': 'commonjs whatsapp-web.js',
        'puppeteer': 'commonjs puppeteer'
      })
    }
    return config
  }
}

module.exports = nextConfig