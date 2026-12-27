import type { NextConfig } from "next";

// Without this, a production deploy with no API URL would silently run on mock data.
const api = process.env.NEXT_PUBLIC_API_URL ?? "";
if (process.env.VERCEL_ENV === "production" && (!api.startsWith("https://") || api.includes("localhost"))) {
  throw new Error("Set NEXT_PUBLIC_API_URL to the deployed https API URL, ending in /api.");
}

const config: NextConfig = {};
export default config;
