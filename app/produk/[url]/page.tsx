"use server"

import { getProductByUrl } from "@/action/product";
import ProductDetail from "@/components/product/ProductDetail";
import { IProduct } from "@/interface";
import { Metadata } from "next";
import { cache } from "react";

const getProduct = cache(async (url: string) => getProductByUrl(url))

const stripHtml = (s = '') => s.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()

export async function generateMetadata(
  { params }: { params: Promise<{ url: string }> }
): Promise<Metadata> {
  const { url } = await params

  let produk
  try {
    produk = (await getProduct(url)).produk
  } catch (err) {
    console.error(err)
    return { title: 'Produk tidak ditemukan', robots: { index: false } }
  }
  if (!produk) return { title: 'Produk tidak ditemukan', robots: { index: false } }

  let thumbnail: string | undefined
  try {
    thumbnail = JSON.parse(produk.images)?.[0]?.[0]
  } catch {}

  const description = stripHtml(produk.description).slice(0, 160)
  const image = thumbnail
    ? `${process.env.METADATA_API}/storage/${thumbnail}`
    : undefined
  const canonical = `/produk/${url}` // sesuaikan dengan route kamu

  return {
    title: produk.name,
    description,
    alternates: { canonical },
    openGraph: {
      type: 'website',
      title: produk.name,
      description,
      url: canonical,
      siteName: 'Bandar Musik Jakarta',
      locale: 'id_ID',
      images: image ? [{ url: image, width: 1200, height: 630, alt: produk.name }] : [],
    },
    twitter: {
      card: 'summary_large_image',
      title: produk.name,
      description,
      images: image ? [image] : [],
    },
  }
}

export default async function ProductPage({ params }: { params: { url: string } }) {
    const { url } = await params
    const response = await getProductByUrl(url)
    const product = response.produk as IProduct

    const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Product',
  name: product.name,
  description: stripHtml(product.description),
  image: product.images[0][0],
  offers: {
    '@type': 'Offer',
    priceCurrency: 'IDR',
    price: product.offlinePrice,
    availability: product.stock > 0
      ? 'https://schema.org/InStock'
      : 'https://schema.org/OutOfStock',
    url: `${process.env.NEXT_PUBLIC_SITE_URL}/produk/${url}`,
  },
}

    if(!product) return <h1>loading</h1>

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <main className="pt-[66px]">
        {product && <ProductDetail product={product}/>}
      </main>
    </>
  );
}