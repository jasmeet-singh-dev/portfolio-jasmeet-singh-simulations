import type { MetadataRoute } from "next";

import { PROJECTS } from "@/lib/projects";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";  // required by the static export

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["", ...PROJECTS.map((p) => `/projects/${p.slug}`), "/projects/nbody/validation"];
  return paths.map((path) => ({ url: `${SITE_URL}${path}/` }));
}
