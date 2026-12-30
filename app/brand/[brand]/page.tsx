import Image from "next/image"
import Link from "next/link"
import { notFound } from "next/navigation"
import { getBrandByName } from "@/action/brand"
import { getSelectedCategories } from "@/action/kategori"
import { getProductByBrand } from "@/action/product"
import ProductsLayout from "@/components/product/ProductsLayout"

import type { Metadata } from "next"
import { cache } from "react"

type Props = {
  params: Promise<{ brand: string }>
  searchParams: Promise<{
    page?: string
    q?: string
    sort?: string
    kategori?: string
    stock?: string
  }>
}

const SITE_URL = "https://www.bandarmusikjakarta.com"
const FALLBACK_IMAGE = "/meta/BMJOG.webp"

const getBrand = cache(getBrandByName)

const brandPath = (brand: string) => `/brand/${encodeURIComponent(decodeURIComponent(brand))}`

const storageUrl = (path?: string | null) =>
  path ? `${process.env.NEXT_PUBLIC_SERVER_API}/storage/${path}` : undefined

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { brand } = await params
  const { page, q, kategori, stock, sort } = await searchParams

  const brandResult = await getBrand(brand)
  if (!brandResult?.brand) notFound()

  const { name, description, image } = brandResult.brand

  const pageNum = Number(page) || 1
  const suffix = pageNum > 1 ? ` - Halaman ${pageNum}` : ""
  const title = `${name} - Alat Musik & Aksesoris Original${suffix}`
  const desc =
    description?.trim().slice(0, 155) ||
    `Belanja produk ${name} di Bandar Musik Jakarta. Pilihan alat musik dan aksesoris ${name} original, harga bersaing, siap kirim ke seluruh Indonesia.`

  const path = pageNum > 1 ? `${brandPath(brand)}?page=${pageNum}` : brandPath(brand)
  const imageUrl = storageUrl(image) ?? FALLBACK_IMAGE
  const isFiltered = Boolean(q || kategori || stock || sort)

  return {
    title,
    description: desc,
    alternates: { canonical: path },
    robots: { index: !isFiltered, follow: true },
    openGraph: {
      type: "website",
      url: path,
      siteName: "Bandar Musik Jakarta",
      title: `${name}${suffix} | Bandar Musik Jakarta`,
      description: desc,
      locale: "id_ID",
      images: [{ url: imageUrl, alt: `Bandar Musik Jakarta - ${name}` }],
    },
    twitter: {
      card: "summary",
      title: `${name}${suffix} | Bandar Musik Jakarta`,
      description: desc,
      images: [imageUrl],
    },
  }
}

export default async function BrandPage({ params, searchParams }: Props) {
  const { brand } = await params
  const { page, q, sort, kategori, stock } = await searchParams

  const brandResult = await getBrand(brand)
  if (!brandResult?.brand) notFound()

  const brandData = brandResult.brand
  const pageValue = Number(page) || 1

  const [result, categories] = await Promise.all([
    getProductByBrand(brand, pageValue, { kategori }),
    getSelectedCategories(brand),
  ])

  const pageUrl = `${SITE_URL}${brandPath(brand)}`
  const logoUrl = storageUrl(brandData.image)

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${pageUrl}#page`,
        url: pageUrl,
        name: `${brandData.name} - Alat Musik & Perlengkapan Recording Original Terlengkap Di Jakarta`,
        description: brandData.description?.trim() || undefined,
        inLanguage: "id-ID",
        isPartOf: {
          "@type": "WebSite",
          name: "Bandar Musik Jakarta",
          url: SITE_URL,
        },
        about: { "@id": `${pageUrl}#brand` },
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: result?.total ?? 0,
        },
      },
      {
        "@type": "Brand",
        "@id": `${pageUrl}#brand`,
        name: brandData.name,
        logo: logoUrl,
        image: logoUrl,
        description: brandData.description?.trim() || undefined,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Beranda", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Brand", item: `${SITE_URL}/brand` },
          { "@type": "ListItem", position: 3, name: brandData.name, item: pageUrl },
        ],
      },
    ],
  }

  const chevron = (
    <svg className="h-3 w-3 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="9 18 15 12 9 6" />
    </svg>
  )

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <div className="mt-[60px] min-h-screen bg-bg-site font-sans md:mt-[66px]">
        <div className="border-b border-dashed border-third/25 pb-8 md:pb-10">
          <div className="mx-auto w-full max-w-[1400px] px-4 sm:px-8 md:px-14">
            <nav className="flex items-center gap-1.5 overflow-x-auto whitespace-nowrap pb-1 pt-5 text-[11px] text-third/50 md:pt-8 md:text-[12px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <Link href="/" className="flex-shrink-0 transition-colors hover:text-third">
                Beranda
              </Link>
              {chevron}
              <Link href="/brand" className="flex-shrink-0 transition-colors hover:text-third">
                Brand
              </Link>
              {chevron}
              <span className="truncate font-semibold capitalize text-third">{brandData.name}</span>
            </nav>

            <div className="mt-6 flex flex-col gap-6 md:mt-8 md:flex-row md:items-center md:gap-10">
              {logoUrl && (
                <div className="relative h-24 w-40 flex-shrink-0 overflow-hidden rounded-sm bg-white shadow-sm ring-1 ring-third/10 md:h-32 md:w-56">
                  <Image
                    src={logoUrl}
                    alt={`Bandar Musik Jakarta - ${brandData.name}`}
                    fill
                    sizes="(max-width: 768px) 160px, 224px"
                    className="object-contain p-4 md:p-5"
                  />
                </div>
              )}

              <div className="min-w-0 flex-1">
                <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-third/50">
                  Brand
                </p>
                <h1 className="font-boldonse text-[clamp(22px,3.5vw,42px)] font-bold uppercase leading-[1.25] text-third">
                  {brandData.name}
                </h1>
                {brandData.description && (
                  <p className="mt-3 max-w-2xl text-[13px] leading-relaxed text-third/60 md:text-[14px]">
                    {brandData.description}
                  </p>
                )}
              </div>

              {result && (
                <div className="flex-shrink-0 border-t border-dashed border-third/25 pt-4 md:border-l md:border-t-0 md:pl-10 md:pt-0">
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-third/50">
                    Total Produk
                  </p>
                  <p className="mt-1 font-boldonse text-[24px] font-bold leading-none text-third md:text-[32px]">
                    {result.total}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {result && (
          <div className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-8 md:px-14 md:py-10">
            <ProductsLayout
              products={result.data}
              totalPages={result.last_page}
              totalProducts={result.total}
              currentPage={result.current_page}
              initialSort={sort!}
              initialKategori={kategori!}
              initialBrand="Semua"
              initialQuery={q!}
              initialStock={stock === "1"}
              hideBrandFilter
              categories={categories}
            />
          </div>
        )}
      </div>
    </>
  )
}