import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE_URL}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/dang-ky`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${SITE_URL}/bang-xep-hang`, changeFrequency: "daily", priority: 0.7 },
    { url: `${SITE_URL}/on-tap`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_URL}/kham-pha-nganh`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/dang-nhap`, changeFrequency: "yearly", priority: 0.3 },
  ];
}
