/** Path the site is served under; files from public/ need it in front, links get it from Next.js. */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "";

/** Full address without a trailing slash, set by the deploy workflow; local builds use localhost. */
export const SITE_URL = process.env.SITE_URL || "http://localhost:3000";
