import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Los PDF llevan el logo: hay que incluir el archivo en las funciones del servidor.
  outputFileTracingIncludes: { "/panel/**": ["./public/logo.png"] },
  // 92 para la foto de portada: con la calidad por defecto se veía lavada.
  images: { qualities: [75, 92] },
  async headers() {
    return [{
      source: "/(.*)",
      headers: [
        { key: "X-Frame-Options", value: "DENY" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      ],
    }];
  },
};

export default nextConfig;
