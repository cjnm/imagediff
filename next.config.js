import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/** @type {import('next').NextConfig} */
const nextConfig = {
    reactStrictMode: true,

    // Set the output file tracing root to silence the warning
    outputFileTracingRoot: __dirname,

    // Configure static file serving
    async rewrites() {
        return [
            {
                source: '/screenshots/:path*',
                destination: '/screenshots/:path*',
            },
        ];
    },

    // Configure headers for better caching of screenshots
    async headers() {
        return [
            {
                source: '/screenshots/:path*',
                headers: [
                    {
                        key: 'Cache-Control',
                        value: 'public, max-age=31536000, immutable',
                    },
                ],
            },
        ];
    },
};

export default nextConfig;