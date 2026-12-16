// app/sitemap.ts
import type { MetadataRoute } from "next";

export const revalidate = 3600; // cache 1 jam, API Laravel tidak dihantam tiap Googlebot datang

const baseUrl = "https://www.bandarmusikjakarta.com";
const sanitizeUrl = (url: string) => url.replace(/[^a-zA-Z0-9\-\/]/g, "-");

async function getJson(path: string) {
  const res = await fetch(`${process.env.SERVER_API}${path}`, {
    headers: { Accept: "application/json" },
    next: { revalidate: 3600 },
  });
  if (!res.ok) throw new Error(`${path} -> ${res.status}`);
  return res.json();
}

const toDate = (v?: string | null) => {
  const d = v ? new Date(v) : null;
  return d && !isNaN(d.getTime()) ? d : undefined;
};

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  try {
    const [produkData, kategoriData] = await Promise.all([
      getJson("/api/produk/all"),
      getJson("/api/kategori"),
    ]);

    const produkUrls: MetadataRoute.Sitemap = produkData.produk.map(
      (p: { url: string; updated_at?: string }) => ({
        url: `${baseUrl}/produk/${sanitizeUrl(p.url)}`,
        lastModified: toDate(p.updated_at),
      })
    );

    const kategoriUrls: MetadataRoute.Sitemap = kategoriData.categories.map(
      (k: { title: string; updated_at?: string }) => ({
        url: `${baseUrl}/kategori/${sanitizeUrl(k.title)}`,
        lastModified: toDate(k.updated_at),
      })
    );

    // lastmod home = update produk paling baru, bukan "sekarang"
    const latest = produkUrls
      .map((u) => u.lastModified as Date | undefined)
      .filter(Boolean)
      .sort((a, b) => b!.getTime() - a!.getTime())[0];

    return [{ url: baseUrl, lastModified: latest }, ...kategoriUrls, ...produkUrls];
  } catch (err) {
    console.error("sitemap error:", err);
    return [{ url: baseUrl }]; // jangan 500, Google bisa menandai sitemap error
  }
}