/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Static export so the whole marketing site can be served as files from the
  // API's Express server at `/` (single-Repl deploy). Directory-style output
  // (trailingSlash) lets serve-static resolve `/pricing` → `/pricing/index.html`.
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
