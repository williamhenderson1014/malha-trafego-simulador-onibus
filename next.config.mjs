const repo = "malha-trafego-simulador-onibus";
const paginas = process.env.PAGES === "1";

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  output: "export",
  trailingSlash: true,
  basePath: paginas ? `/${repo}` : undefined,
  assetPrefix: paginas ? `/${repo}/` : undefined,
  images: { unoptimized: true },
};

export default nextConfig;
