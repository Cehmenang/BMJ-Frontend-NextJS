import { getProductByUrl } from "@/action/product";
import ProductDetail from "@/components/product/ProductDetail";
import { IProduct } from "@/interface";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";

type Props = { params: Promise<{ url: string }> };

const SITE_URL = "https://www.bandarmusikjakarta.com";

const getProduct = cache(async (url: string) => getProductByUrl(url));

const stripHtml = (s = "") =>
  s.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

// images bisa berupa string JSON atau sudah berbentuk array
function getImageUrl(images: unknown): string | undefined {
  try {
    const parsed = typeof images === "string" ? JSON.parse(images) : images;
    const path = parsed?.[0]?.[0];
    return path ? `${process.env.METADATA_API}/storage/${path}` : undefined;
  } catch {
    return undefined;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { url } = await params;
  const product = (await getProduct(url))?.produk;
  if (!product) notFound();

  const title = product.name;
  const description =
    stripHtml(product.description).slice(0, 160) ||
    `Beli ${product.name} original di Bandar Musik Jakarta.`;
  const image = getImageUrl(product.images);
  const canonical = `/produk/${url}`;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      type: "website",
      title,
      description,
      url: canonical,
      siteName: "Bandar Musik Jakarta",
      locale: "id_ID",
      images: image ? [{ url: image, alt: title }] : ["/meta/BMJOG.webp"],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image ?? "/meta/BMJOG.webp"],
    },
  };
}

export default async function ProductPage({ params }: Props) {
  const { url } = await params;
  const product = (await getProduct(url))?.produk as IProduct | undefined;
  if (!product) notFound();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: stripHtml(product.description),
    image: getImageUrl(product.images),
    offers: {
      "@type": "Offer",
      priceCurrency: "IDR",
      price: product.offlinePrice,
      availability:
        product.stock > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
      url: `${SITE_URL}/produk/${url}`,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <main className="pt-[66px]">
        <ProductDetail product={product} />
      </main>
    </>
  );
}