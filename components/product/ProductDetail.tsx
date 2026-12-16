"use client";
import { useState, useEffect, useRef, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ShoppingCart,
  ChevronLeft,
  ChevronRight,
  X,
  Play,
  Truck,
  ShieldCheck,
  PiggyBank,
  Eye,
  Share2,
  Maximize2,
  Minus,
  Plus,
  Info,
} from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import ZoomImage from "./ZoomImage";
import ProductFaq from "./ProductFaq";
import RelatedProducts from "./RelatedProducts";
import { createWishlist } from "@/action/wishlist";
import { getRelated } from "@/action/product";
import { IProduct } from "@/interface";
import { useRouter } from "next/navigation";

type TabKey = "deskripsi" | "fitur" | "spesifikasi";
type VariantOption = {
  id: number;
  variant_id: number;
  name: string;
  image: string;
  harga: string;
  created_at: string;
  updated_at: string;
};
type Variant = {
  id: number;
  produk_id: string;
  type: string;
  options: VariantOption[];
  created_at: string;
  updated_at: string;
};

const STORAGE = process.env.NEXT_PUBLIC_SERVER_API;

function formatPrice(price: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(price);
}

function parsePrice(value?: string | number | null) {
  if (value === undefined || value === null || value === "") return null;
  const str = String(value).trim();
  const num = parseInt(str.includes(" ") ? str.split(" ")[0].trim() : str);
  return isNaN(num) ? null : num;
}

function getYoutubeId(url: string): string | null {
  const match = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  return match ? match[1] : null;
}

const getYoutubeThumbnail = (id: string) => `https://img.youtube.com/vi/${id}/hqdefault.jpg`;

// "Bahan: Spruce" -> ["Bahan", "Spruce"]; teks tanpa titik dua tampil satu baris penuh
function splitSpec(s: string): [string | null, string] {
  const i = s.indexOf(":");
  if (i > 0 && i < 40) return [s.slice(0, i).trim(), s.slice(i + 1).trim()];
  return [null, s];
}

function FullscreenViewer({
  images,
  initialIndex,
  alt,
  onClose,
}: {
  images: string[];
  initialIndex: number;
  alt: string;
  onClose: () => void;
}) {
  const [idx, setIdx] = useState(initialIndex);
  const nav = (dir: number) => setIdx((i) => (i + dir + images.length) % images.length);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") nav(1);
      if (e.key === "ArrowLeft") nav(-1);
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      className="fixed inset-0 z-[70] flex flex-col items-center justify-center gap-4 bg-black/90"
      onClick={onClose}
    >
      <button
        onClick={onClose}
        aria-label="Tutup"
        className="absolute right-5 top-5 flex h-10 w-10 items-center justify-center rounded-sm bg-white/10 text-white transition-colors hover:bg-white/20"
      >
        <X className="h-4 w-4" />
      </button>
      <button
        onClick={(e) => {
          e.stopPropagation();
          nav(-1);
        }}
        aria-label="Gambar sebelumnya"
        className="absolute left-4 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-sm border border-white/15 bg-white/10 text-white transition-colors hover:bg-second/40"
      >
        <ChevronLeft className="h-5 w-5" />
      </button>
      <Image
        width={900}
        height={900}
        sizes="(max-width: 768px) 90vw, 60vw"
        src={`${STORAGE}/storage/${images[idx]}`}
        alt={`${alt} - gambar ${idx + 1}`}
        className="max-h-[65vh] max-w-[88vw] rounded-sm bg-white object-contain"
        onClick={(e) => e.stopPropagation()}
      />
      <div
        className="flex max-w-[90vw] gap-2.5 overflow-x-auto pb-1"
        onClick={(e) => e.stopPropagation()}
        style={{ scrollbarWidth: "none" }}
      >
        {images.map((src, i) => (
          <button
            key={i}
            onClick={() => setIdx(i)}
            aria-label={`Lihat gambar ${i + 1}`}
            className={`h-12 w-12 flex-shrink-0 overflow-hidden rounded-sm border-2 transition-all sm:h-14 sm:w-14 ${
              i === idx ? "border-second opacity-100" : "border-transparent opacity-50 hover:opacity-80"
            }`}
          >
            <Image
              width={120}
              height={120}
              sizes="56px"
              alt=""
              src={`${STORAGE}/storage/${src}`}
              className="h-full w-full bg-white object-contain p-1"
            />
          </button>
        ))}
      </div>
      <span className="absolute bottom-6 left-1/2 -translate-x-1/2 text-[12px] text-white/60">
        {idx + 1} / {images.length}
      </span>
      <button
        onClick={(e) => {
          e.stopPropagation();
          nav(1);
        }}
        aria-label="Gambar selanjutnya"
        className="absolute right-4 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-sm border border-white/15 bg-white/10 text-white transition-colors hover:bg-second/40"
      >
        <ChevronRight className="h-5 w-5" />
      </button>
    </div>
  );
}

export default function ProductDetail({ product }: { product?: any }) {
  const [activeImg, setActiveImg] = useState(0);
  const [activeImgSrc, setActiveImgSrc] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);
  const [toast, setToast] = useState({ show: false, message: "" });
  const [tab, setTab] = useState<TabKey>("deskripsi");
  const [fsOpen, setFsOpen] = useState(false);
  const [showingVideo, setShowingVideo] = useState(false);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const [selectedOptions, setSelectedOptions] = useState<Record<number, VariantOption>>({});
  const [related, setRelated] = useState<IProduct[] | []>([]);
  const [showSticky, setShowSticky] = useState(false);

  const toastRef = useRef<HTMLDivElement>(null);
  const mainImgRef = useRef<HTMLImageElement>(null);
  const imgWrapRef = useRef<HTMLDivElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);
  const touchX = useRef<number | null>(null);
  const router = useRouter();

  /* ---------- view tracker ---------- */
  useEffect(() => {
    if (!product?.id) return;
    const getClientCookie = (name: string) => {
      const value = `; ${document.cookie}`;
      const parts = value.split(`; ${name}=`);
      if (parts.length === 2) return parts.pop()?.split(";").shift();
      return null;
    };
    const token = getClientCookie("access_token");
    const guestId = getClientCookie("guest_id");

    fetch(`${STORAGE}/api/produk/${product.id}/view`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: JSON.stringify({ guest_id: token ? null : guestId }),
    })
      .then((res) => res.json())
      .then((data) => console.log("Log View Tracker:", data.message))
      .catch((err) => console.error("Gagal mendaftarkan data view:", err));
  }, [product?.id]);

  /* ---------- toast ---------- */
  useEffect(() => {
    if (!toast.show || !toastRef.current) return;
    import("gsap").then((mod) => {
      const gsap = mod.gsap ?? mod.default;
      gsap.fromTo(
        toastRef.current,
        { y: -40, opacity: 0, scale: 0.9 },
        { y: 0, opacity: 1, scale: 1, duration: 0.45, ease: "back.out(1.5)" }
      );
      gsap.to(toastRef.current, {
        y: -30,
        opacity: 0,
        scale: 0.95,
        delay: 3,
        duration: 0.3,
        ease: "power2.in",
        onComplete: () => setToast({ show: false, message: "" }),
      });
    });
  }, [toast.show]);

  const handleCloseToast = () => {
    if (!toastRef.current) return;
    import("gsap").then((mod) => {
      const gsap = mod.gsap ?? mod.default;
      gsap.killTweensOf(toastRef.current);
      gsap.to(toastRef.current, {
        y: -30,
        opacity: 0,
        scale: 0.95,
        duration: 0.3,
        ease: "power2.in",
        onComplete: () => setToast({ show: false, message: "" }),
      });
    });
  };

  /* ---------- related ---------- */
  useEffect(() => {
    if (product) {
      (async () => setRelated(await getRelated(product.kategoriId, product.url)))();
    }
  }, [product]);

  /* ---------- bar beli di mobile: muncul saat tombol utama keluar layar ---------- */
  useEffect(() => {
    const el = ctaRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setShowSticky(!entry.isIntersecting), {
      threshold: 0,
    });
    io.observe(el);
    return () => io.disconnect();
  }, [product?.id]);

  /* ---------- data turunan ---------- */
  const imageList: string[] = (() => {
    const raw = product?.images;
    try {
      return typeof raw === "string" ? JSON.parse(raw) : raw ?? [];
    } catch {
      return [];
    }
  })();

  const variants: Variant[] = product?.variants ?? [];
  const allVariantsSelected = variants.length === 0 || variants.every((v) => selectedOptions[v.id]);
  const videoId = product?.video ? getYoutubeId(product.video) : null;

  const mainSrcPath = activeImgSrc ?? imageList[activeImg];
  const currentSrc = mainSrcPath ? `${STORAGE}/storage/${mainSrcPath}` : null;

  const activePrice: number = (() => {
    const selected = Object.values(selectedOptions);
    if (selected.length === 0) return product?.offlinePrice ?? 0;
    const last = selected.at(-1);
    if (!last?.harga) return product?.offlinePrice ?? 0;
    const num = Number(last.harga.replace(/\./g, "").replace(/,/g, ""));
    return isNaN(num) ? product?.offlinePrice ?? 0 : num;
  })();

  const waUrl = useMemo(() => {
    if (!product) return null;
    const offline = parsePrice(product.offlinePrice);
    const msg = encodeURIComponent(
      `Halo, saya ingin menanyakan ketersediaan :\nNama Produk: ${product.name}\nHarga Offline: ${
        offline ? formatPrice(offline) : "-"
      }\nTokopedia: ${product.tautan ? product.tautan : "https://www.tokopedia.com/bandarmusikjakarta"}\n\nApakah barangnya tersedia dan harganya sesuai?\nUntuk detailnya ada disini https://bandarmusikjakarta.com/produk/${product.url}. Terimakasih`
    );
    return `https://wa.me/6281929290560?text=${msg}`;
  }, [product]);

  /* ---------- aksi ---------- */
  const popImage = (callback: () => void) => {
    import("gsap").then((mod) => {
      const gsap = mod.gsap ?? mod.default;
      const target = imgWrapRef.current;
      if (target) {
        gsap.killTweensOf(target);
        gsap.fromTo(
          target,
          { scale: 0.7, opacity: 0.5 },
          { scale: 1, opacity: 1, duration: 0.35, ease: "back.out(1.6)" }
        );
      }
      callback();
    });
  };

  const switchImg = (idx: number) => {
    setActiveImg(idx);
    setActiveImgSrc(null);
    setShowingVideo(false);
    setVideoPlaying(false);
    popImage(() => {});
  };

  const stepImg = (dir: number) => {
    const total = imageList.length;
    if (total === 0) return;
    switchImg((activeImg + dir + total) % total);
  };

  const toggleOption = (variantId: number, option: VariantOption) => {
    const isSame = selectedOptions[variantId]?.id === option.id;
    setSelectedOptions((prev) => {
      if (isSame) {
        const next = { ...prev };
        delete next[variantId];
        return next;
      }
      return { ...prev, [variantId]: option };
    });
    setShowingVideo(false);
    popImage(() => setActiveImgSrc(isSame ? null : option.image || null));
  };

  const openVideo = () => {
    setShowingVideo(true);
    setVideoPlaying(false);
    setActiveImgSrc(null);
    popImage(() => {});
  };

  const handleShare = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: product?.name, url });
      } else {
        await navigator.clipboard.writeText(url);
        setToast({ show: true, message: "Tautan produk berhasil disalin!" });
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddToCart = async () => {
    if (adding || !allVariantsSelected) return;
    setAdding(true);
    try {
      await createWishlist(product.id, qty);
      router.refresh();
      setToast({ show: true, message: "Produk berhasil ditambahkan ke keranjang!" });
    } catch (err) {
      console.error("Gagal menambah barang:", err);
    } finally {
      setAdding(false);
    }
  };

  const goToDetail = (key: TabKey) => {
    setTab(key);
    document.getElementById("detail-produk")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const onTouchStart = (e: React.TouchEvent) => {
    touchX.current = e.touches[0].clientX;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchX.current;
    touchX.current = null;
    if (Math.abs(dx) > 50) stepImg(dx < 0 ? 1 : -1);
  };

  if (!product) return null;

  /* ---------- nilai tampilan ---------- */
  const isVideo = showingVideo && !!videoId;

  const offlineNum = parsePrice(product.offlinePrice);
  const pricelistNum = parsePrice(product.pricelist);
  const hasVariantPrice = Object.values(selectedOptions).some((o) => o?.harga);
  const showMainPrice = !!offlineNum || hasVariantPrice;
  const displayNum = showMainPrice ? Number(activePrice) : pricelistNum;
  const mainPriceText = showMainPrice
    ? formatPrice(Number(activePrice))
    : pricelistNum
    ? formatPrice(pricelistNum)
    : null;
  const strikePrice = showMainPrice ? pricelistNum : null;
  const discount =
    strikePrice && displayNum && strikePrice > displayNum
      ? Math.round(((strikePrice - displayNum) / strikePrice) * 100)
      : null;

  const stockNum = Number(product.stock);
  const stockBadge =
    stockNum > 0
      ? {
          label: stockNum <= 5 ? `Stok tinggal ${stockNum}` : "Stok tersedia",
          cls: "border-emerald-600/30 bg-emerald-50 text-emerald-800",
        }
      : stockNum < 0
      ? { label: "Pre-Order", cls: "border-amber-600/40 bg-amber-50 text-amber-900" }
      : { label: "Stok habis, tanya admin", cls: "border-red-500/30 bg-red-50 text-red-700" };
  const maxQty = stockNum > 0 ? stockNum : 99;
  const cartLabel = stockNum < 0 ? "Pre-Order" : "Tambah ke Keranjang";

  const shortDesc: string = product.description ?? "";
  const hasFitur = Array.isArray(product.fitur) && product.fitur.length > 0;
  const hasSpec = Array.isArray(product.spesifikasi) && product.spesifikasi.length > 0;

  const metaItems = [
    { label: "Berat", value: product.weight },
    { label: "SKU", value: product.sku },
    { label: "Garansi", value: product.warranty },
    { label: "Stok", value: stockNum > 0 ? `${stockNum} unit` : stockNum < 0 ? "Pre-Order" : "Habis" },
  ];

  const trustItems = [
    { Icon: Truck, title: "Pengiriman cepat", sub: "Dikemas aman sampai tujuan" },
    {
      Icon: ShieldCheck,
      title: product.warranty ? `Garansi ${product.warranty}` : "Garansi",
      sub: "Berlaku sejak tanggal pembelian",
    },
    { Icon: PiggyBank, title: "Harga terbaik", sub: "Kualitas bagus, harga bersahabat" },
  ];

  const tabs: { key: TabKey; label: string }[] = [
    { key: "deskripsi", label: "Deskripsi" },
    { key: "fitur", label: "Fitur" },
    { key: "spesifikasi", label: "Spesifikasi" },
  ];

  const sideBtn =
    "flex h-10 w-10 items-center justify-center rounded-sm bg-white text-third ring-1 ring-third/10 transition-colors duration-200 hover:bg-third hover:text-white";
  const thumbBase =
    "h-16 w-16 flex-shrink-0 overflow-hidden rounded-sm bg-white transition-all duration-200 md:h-[72px] md:w-[72px]";
  const thumbActive = "ring-2 ring-third";
  const thumbIdle = "opacity-60 ring-1 ring-third/10 hover:opacity-100";
  const dashed = "border-t border-dashed border-third/25";
  const rowLine = "border-b border-dashed border-third/20 last:border-b-0";
  const stop = (fn: () => void) => (e: React.MouseEvent) => {
    e.stopPropagation();
    fn();
  };

  return (
    <>
      {/* ---------- toast ---------- */}
      {toast.show && (
        <div
          ref={toastRef}
          role="status"
          className="fixed right-4 top-20 z-[80] flex max-w-sm items-center gap-3 rounded-sm bg-third px-4 py-3 text-white shadow-xl will-change-transform"
        >
          <div className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-sm bg-second">
            <svg className="h-3.5 w-3.5 text-third" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </div>
          <div className="flex flex-col">
            <p className="text-[13px] font-semibold leading-tight tracking-wide">Berhasil!</p>
            <p className="mt-0.5 text-[11px] leading-snug text-white/60">{toast.message}</p>
          </div>
          <button onClick={handleCloseToast} aria-label="Tutup" className="ml-2 text-white/50 transition-colors hover:text-white">
            <X size={14} />
          </button>
        </div>
      )}

      {fsOpen && (
        <FullscreenViewer
          images={imageList}
          initialIndex={activeImg}
          alt={product.name}
          onClose={() => setFsOpen(false)}
        />
      )}

      <div className="min-h-screen bg-bg-site font-sans">
        <div className="mx-auto w-full max-w-[1400px] px-4 pb-28 sm:px-8 md:px-14 md:pb-24">
          {/* ---------- breadcrumb ---------- */}
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 overflow-x-auto whitespace-nowrap pb-1 pt-5 text-[11px] text-third/55 md:pt-8 md:text-[12px]"
            style={{ scrollbarWidth: "none" }}
          >
            <Link href="/" className="flex-shrink-0 transition-colors hover:text-third">Beranda</Link>
            <ChevronRight className="h-3 w-3 flex-shrink-0" />
            <Link href={`/kategori/${product.kategoriId}`} className="flex-shrink-0 transition-colors hover:text-third">
              {product.kategoriId}
            </Link>
            <ChevronRight className="h-3 w-3 flex-shrink-0" />
            <Link href={`/brand/${product.brandId}`} className="flex-shrink-0 transition-colors hover:text-third">
              {product.brandId}
            </Link>
            <ChevronRight className="h-3 w-3 flex-shrink-0" />
            <span className="truncate font-semibold text-third">{product.name}</span>
          </nav>

          <div className="mt-5 grid items-start gap-8 md:mt-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-14">
            {/* ================= GALERI ================= */}
            <div className="flex flex-col gap-3 lg:sticky lg:top-24">
              <div className="flex gap-3">
                <div
                  className={`relative min-w-0 flex-1 overflow-hidden rounded-sm bg-white ring-1 ring-third/5 ${
                    isVideo ? "" : "cursor-zoom-in"
                  }`}
                  onClick={() => {
                    if (isVideo) {
                      if (!videoPlaying) setVideoPlaying(true);
                    } else if (currentSrc) {
                      setFsOpen(true);
                    }
                  }}
                  onTouchStart={isVideo ? undefined : onTouchStart}
                  onTouchEnd={isVideo ? undefined : onTouchEnd}
                >
                  <div ref={imgWrapRef} className="aspect-square w-full p-4 md:p-8">
                    {isVideo ? (
                      videoPlaying ? (
                        <iframe
                          src={`https://www.youtube.com/embed/${videoId}?autoplay=1`}
                          title={`Video ${product.name}`}
                          className="h-full w-full rounded-sm"
                          allow="autoplay; encrypted-media; clipboard-write; gyroscope; picture-in-picture; web-share"
                          allowFullScreen
                          onClick={(e) => e.stopPropagation()}
                        />
                      ) : (
                        <div className="group relative h-full w-full overflow-hidden rounded-sm">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={getYoutubeThumbnail(videoId as string)}
                            alt={`Video ${product.name}`}
                            className="h-full w-full object-cover opacity-80 transition-opacity duration-200 group-hover:opacity-95"
                          />
                          <div className="absolute inset-0 flex items-center justify-center">
                            <div className="flex h-14 w-14 items-center justify-center rounded-sm bg-third/85 shadow-xl transition-colors duration-200 group-hover:bg-third md:h-16 md:w-16">
                              <Play className="ml-1 h-6 w-6 text-second md:h-7 md:w-7" fill="#f9ad52" />
                            </div>
                          </div>
                        </div>
                      )
                    ) : currentSrc ? (
                      <ZoomImage
                        src={currentSrc}
                        width="400"
                        height="400"
                        alt={product.name}
                        productRef={mainImgRef}
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center rounded-sm bg-third/5 text-[13px] text-third/50">
                        Gambar belum tersedia
                      </div>
                    )}
                  </div>

                  {/* penanda posisi gambar */}
                  {!isVideo && imageList.length > 1 && !activeImgSrc && (
                    <span className="absolute bottom-2 left-2 rounded-sm bg-third/75 px-2 py-1 text-[11px] font-semibold leading-none text-white md:hidden">
                      {activeImg + 1} / {imageList.length}
                    </span>
                  )}

                  {/* kontrol khusus mobile */}
                  <button onClick={stop(handleShare)} aria-label="Bagikan produk" className={`${sideBtn} absolute right-2 top-2 h-9 w-9 md:hidden`}>
                    <Share2 size={15} />
                  </button>
                  {imageList.length > 1 && (
                    <>
                      <button onClick={stop(() => stepImg(-1))} aria-label="Gambar sebelumnya" className={`${sideBtn} absolute left-2 top-1/2 h-9 w-9 -translate-y-1/2 md:hidden`}>
                        <ChevronLeft size={16} />
                      </button>
                      <button onClick={stop(() => stepImg(1))} aria-label="Gambar selanjutnya" className={`${sideBtn} absolute right-2 top-1/2 h-9 w-9 -translate-y-1/2 md:hidden`}>
                        <ChevronRight size={16} />
                      </button>
                    </>
                  )}
                </div>

                {/* kontrol desktop */}
                <div className="hidden flex-col justify-between md:flex">
                  <div className="flex flex-col gap-3">
                    <button onClick={handleShare} aria-label="Bagikan produk" className={sideBtn}>
                      <Share2 size={16} />
                    </button>
                    <button onClick={() => currentSrc && setFsOpen(true)} aria-label="Perbesar gambar" className={sideBtn}>
                      <Maximize2 size={16} />
                    </button>
                  </div>
                  {imageList.length > 1 && (
                    <div className="flex flex-col gap-3">
                      <button onClick={() => stepImg(-1)} aria-label="Gambar sebelumnya" className={sideBtn}>
                        <ChevronLeft size={18} />
                      </button>
                      <button onClick={() => stepImg(1)} aria-label="Gambar selanjutnya" className={sideBtn}>
                        <ChevronRight size={18} />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* thumbnail: hanya foto produk dan video */}
              {(imageList.length > 1 || videoId) && (
                <div className="flex gap-2 overflow-x-auto pb-1 md:gap-3" style={{ scrollbarWidth: "none" }}>
                  {imageList.map((src: string, i: number) => (
                    <button
                      key={i}
                      onClick={() => switchImg(i)}
                      aria-label={`Lihat gambar ${i + 1}`}
                      className={`${thumbBase} ${!isVideo && !activeImgSrc && i === activeImg ? thumbActive : thumbIdle}`}
                    >
                      <Image
                        width={200}
                        height={200}
                        sizes="80px"
                        src={`${STORAGE}/storage/${src}`}
                        alt=""
                        className="h-full w-full object-contain p-1.5"
                      />
                    </button>
                  ))}
                  {videoId && (
                    <button
                      onClick={openVideo}
                      aria-label="Putar video produk"
                      className={`${thumbBase} relative ${isVideo ? thumbActive : thumbIdle}`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={getYoutubeThumbnail(videoId)} alt="" className="h-full w-full object-cover" />
                      <div className="absolute inset-0 flex items-center justify-center bg-black/25">
                        <div className="flex h-6 w-6 items-center justify-center rounded-sm bg-third/85">
                          <Play className="ml-0.5 h-3 w-3 text-second" fill="#f9ad52" />
                        </div>
                      </div>
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* ================= INFO & PEMBELIAN ================= */}
            <div className="flex flex-col gap-5 lg:pt-1">
              {/* judul */}
              <div>
                <Link
                  href={`/brand/${product.brandId}`}
                  className="text-[12px] font-medium text-third/60 transition-colors hover:text-third md:text-[13px]"
                >
                  {product.brandId}
                </Link>
                <h1 className="mt-1 font-poppins text-[clamp(20px,2.2vw,28px)] font-black leading-tight text-third">
                  {product.name}
                </h1>
                {(product.sku || product.warranty) && (
                  <p className="mt-1.5 text-[12px] text-third/55">
                    {product.sku && <>SKU {product.sku}</>}
                    {product.sku && product.warranty && <span className="mx-1.5">|</span>}
                    {product.warranty && <>Garansi {product.warranty}</>}
                  </p>
                )}
              </div>

              {/* harga */}
              <div className="flex flex-col gap-2.5 rounded-sm bg-white p-4 ring-1 ring-third/10">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  {mainPriceText && (
                    <span className="text-[28px] font-black leading-none text-third md:text-[32px]">
                      {mainPriceText}
                    </span>
                  )}
                  {discount && (
                    <span className="rounded-sm border border-amber-600 bg-amber-100 px-1.5 py-[3px] text-[11px] font-bold leading-none text-third">
                      Hemat {discount}%
                    </span>
                  )}
                </div>
                {strikePrice && (
                  <p className="text-[13px] text-third/55">
                    Harga normal <span className="line-through">{formatPrice(strikePrice)}</span>
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-dashed border-third/20 pt-3">
                  <span className={`rounded-sm border px-2 py-1 text-[12px] font-semibold leading-none ${stockBadge.cls}`}>
                    {stockBadge.label}
                  </span>
                  <span className="flex items-center gap-1.5 text-[12px] text-third/55">
                    <Eye className="h-4 w-4" />
                    <span className="font-semibold text-third">{product.views_count ?? 0}</span> dilihat
                  </span>
                </div>

                {waUrl && (
                  <Link
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[12px] text-third/65 underline-offset-2 hover:text-third hover:underline"
                  >
                    Ada harga spesial? Tanya admin via WhatsApp
                  </Link>
                )}
              </div>

              {/* varian */}
              {variants.length > 0 && (
                <div className="flex flex-col gap-4">
                  {variants.map((variant) => (
                    <div key={variant.id}>
                      <p className="mb-2.5 text-[14px] text-third/60">
                        {variant.type}:{" "}
                        <span className="font-bold text-third">
                          {selectedOptions[variant.id]?.name ?? "belum dipilih"}
                        </span>
                      </p>
                      <div className="flex flex-wrap gap-2.5">
                        {variant.options.map((option) => {
                          const isSelected = selectedOptions[variant.id]?.id === option.id;
                          return (
                            <button
                              key={option.id}
                              type="button"
                              aria-pressed={isSelected}
                              onClick={() => toggleOption(variant.id, option)}
                              className={`flex min-h-[44px] min-w-[56px] items-center justify-center gap-2 rounded-sm border px-3.5 py-2 text-[13px] font-bold leading-none transition-colors duration-200 ${
                                isSelected
                                  ? "border-third bg-third/10 text-third ring-1 ring-third"
                                  : "border-third/15 bg-white text-third/70 hover:border-third/40"
                              }`}
                            >
                              {option.image && (
                                <Image
                                  width={64}
                                  height={64}
                                  sizes="32px"
                                  src={`${STORAGE}/storage/${option.image}`}
                                  alt=""
                                  className="h-8 w-8 flex-shrink-0 rounded-sm bg-white object-contain"
                                />
                              )}
                              {option.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* tombol beli */}
              <div ref={ctaRef} className="flex flex-col gap-3">
                <div className="flex items-stretch gap-3">
                  <div className="flex items-center overflow-hidden rounded-sm border border-third/20 bg-white">
                    <button
                      onClick={() => setQty((q) => Math.max(1, q - 1))}
                      disabled={qty <= 1}
                      aria-label="Kurangi jumlah"
                      className="flex h-12 w-10 items-center justify-center text-third transition-colors hover:bg-third/5 disabled:text-third/25 disabled:hover:bg-transparent"
                    >
                      <Minus size={16} strokeWidth={2.5} />
                    </button>
                    <span className="w-8 text-center text-[15px] font-bold text-third" aria-live="polite">
                      {qty}
                    </span>
                    <button
                      onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
                      disabled={qty >= maxQty}
                      aria-label="Tambah jumlah"
                      className="flex h-12 w-10 items-center justify-center text-third transition-colors hover:bg-third/5 disabled:text-third/25 disabled:hover:bg-transparent"
                    >
                      <Plus size={16} strokeWidth={2.5} />
                    </button>
                  </div>

                  <button
                    disabled={!allVariantsSelected || adding}
                    onClick={handleAddToCart}
                    className="flex h-12 flex-1 items-center justify-center gap-2 rounded-sm bg-third px-4 text-[14px] font-bold text-white transition-all duration-200 hover:bg-second hover:text-third active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-third/40 disabled:hover:bg-slate-200 disabled:hover:text-third/40"
                  >
                    <ShoppingCart strokeWidth={2.5} className="h-[18px] w-[18px]" />
                    <span>
                      {adding
                        ? "Menambahkan..."
                        : !allVariantsSelected
                        ? `Pilih ${variants.filter((v) => !selectedOptions[v.id]).map((v) => v.type).join(", ")} dulu`
                        : cartLabel}
                    </span>
                  </button>
                </div>

                <div className="flex items-stretch gap-3">
                  {waUrl && (
                    <Link
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex h-12 flex-1 items-center justify-center gap-2 rounded-sm border border-third bg-transparent px-3 text-[13px] font-bold text-third transition-colors duration-200 hover:bg-third hover:text-white sm:text-[14px]"
                    >
                      <FaWhatsapp size={20} className="flex-shrink-0" />
                      Tanya stok via WhatsApp
                    </Link>
                  )}
                  <Link
                    href={product.tautan || "https://www.tokopedia.com/bandarmusikjakarta"}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex h-12 flex-shrink-0 items-center justify-center gap-2 rounded-sm border border-third/20 bg-white px-3.5 text-[13px] font-bold text-third transition-colors duration-200 hover:border-third sm:text-[14px]"
                  >
                    <Image src="/tokped.webp" alt="" width={22} height={22} />
                    Tokopedia
                  </Link>
                </div>

                <div className="flex items-start gap-2 rounded-sm border border-amber-500/40 bg-amber-50 px-3 py-2.5 text-amber-900">
                  <Info size={15} className="mt-[1px] flex-shrink-0 text-amber-600" />
                  <p className="text-[12px] leading-snug">
                    Tanyakan ketersediaan barang lewat WhatsApp sebelum memesan.
                  </p>
                </div>
              </div>

              {/* ringkasan deskripsi */}
              {shortDesc && (
                <div className={`${dashed} pt-5`}>
                  <p className="line-clamp-3 max-w-[68ch] whitespace-pre-line text-[13px] leading-relaxed text-third/70">
                    {shortDesc}
                  </p>
                  {(shortDesc.length > 180 || hasFitur || hasSpec) && (
                    <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
                      {shortDesc.length > 180 && (
                        <button onClick={() => goToDetail("deskripsi")} className="text-[13px] font-bold text-third underline-offset-2 hover:underline">
                          Baca selengkapnya
                        </button>
                      )}
                      {hasFitur && (
                        <button onClick={() => goToDetail("fitur")} className="text-[13px] font-bold text-third underline-offset-2 hover:underline">
                          Lihat fitur
                        </button>
                      )}
                      {hasSpec && (
                        <button onClick={() => goToDetail("spesifikasi")} className="text-[13px] font-bold text-third underline-offset-2 hover:underline">
                          Lihat spesifikasi
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* kepercayaan */}
              <div className={`${dashed} pt-5`}>
                <div className="grid grid-cols-3 gap-2 sm:gap-0">
                  {trustItems.map(({ Icon, title, sub }, i) => (
                    <div
                      key={title}
                      className={`flex flex-col items-start gap-1.5 sm:flex-row sm:gap-2.5 sm:px-4 ${
                        i === 0 ? "sm:pl-0" : "sm:border-l sm:border-dashed sm:border-third/25"
                      }`}
                    >
                      <Icon size={22} strokeWidth={1.75} className="flex-shrink-0 text-third sm:mt-0.5" />
                      <div>
                        <p className="text-[12px] font-bold leading-tight text-third md:text-[13px]">{title}</p>
                        <p className="mt-0.5 text-[11px] leading-snug text-third/60 md:text-[12px]">{sub}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* ================= DETAIL PRODUK (tab) ================= */}
          <section id="detail-produk" className={`mt-12 scroll-mt-24 pt-8 md:mt-16 md:pt-10 ${dashed}`}>
            <div role="tablist" aria-label="Detail produk" className="flex overflow-x-auto border-b border-dashed border-third/25" style={{ scrollbarWidth: "none" }}>
              {tabs.map(({ key, label }) => (
                <button
                  key={key}
                  role="tab"
                  id={`tab-${key}`}
                  aria-selected={tab === key}
                  aria-controls={`panel-${key}`}
                  onClick={() => setTab(key)}
                  className={`relative whitespace-nowrap px-5 py-3.5 text-[14px] font-bold transition-colors duration-150 md:px-6 ${
                    tab === key ? "text-third" : "text-third/45 hover:text-third/75"
                  }`}
                >
                  {label}
                  <span
                    className={`absolute bottom-0 left-0 h-[2px] w-full origin-left bg-second transition-transform duration-300 ${
                      tab === key ? "scale-x-100" : "scale-x-0"
                    }`}
                  />
                </button>
              ))}
            </div>

            <div
              role="tabpanel"
              id={`panel-${tab}`}
              aria-labelledby={`tab-${tab}`}
              className="grid gap-10 py-6 md:py-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,360px)]"
            >
              <div className="min-w-0">
                {tab === "deskripsi" &&
                  (shortDesc ? (
                    <p className="max-w-[68ch] whitespace-pre-line text-[14px] leading-relaxed text-third/80">{shortDesc}</p>
                  ) : (
                    <p className="text-sm italic text-third/45">Belum ada deskripsi untuk produk ini.</p>
                  ))}

                {tab === "fitur" &&
                  (hasFitur ? (
                    <ul className="flex max-w-[68ch] list-none flex-col">
                      {product.fitur.map((f: string, i: number) => (
                        <li key={i} className={`flex items-start gap-3 py-3 text-[14px] leading-relaxed text-third/80 ${rowLine}`}>
                          <span className="mt-[9px] h-1.5 w-1.5 flex-shrink-0 bg-second" />
                          {f}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm italic text-third/45">Belum ada informasi fitur.</p>
                  ))}

                {tab === "spesifikasi" &&
                  (hasSpec ? (
                    <div className="flex max-w-[68ch] flex-col">
                      {product.spesifikasi.map((s: string, i: number) => {
                        const [label, value] = splitSpec(s);
                        return label ? (
                          <div key={i} className={`grid grid-cols-[130px_minmax(0,1fr)] gap-4 py-3 text-[14px] sm:grid-cols-[180px_minmax(0,1fr)] ${rowLine}`}>
                            <span className="text-third/55">{label}</span>
                            <span className="font-semibold text-third">{value}</span>
                          </div>
                        ) : (
                          <p key={i} className={`py-3 text-[14px] leading-relaxed text-third/80 ${rowLine}`}>
                            {value}
                          </p>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-sm italic text-third/45">Belum ada informasi spesifikasi.</p>
                  ))}
              </div>

              {/* info singkat selalu terlihat di samping tab */}
              <aside className="h-fit rounded-sm bg-white p-4 ring-1 ring-third/10">
                <p className="mb-1 text-[14px] font-bold text-third">Informasi produk</p>
                {metaItems.map((m) => (
                  <div key={m.label} className={`flex items-center justify-between gap-4 py-2.5 ${rowLine}`}>
                    <span className="text-[13px] text-third/55">{m.label}</span>
                    <span className="text-right text-[13px] font-semibold text-third">{m.value || "-"}</span>
                  </div>
                ))}
              </aside>
            </div>
          </section>

          <div className={`mt-10 pt-10 md:mt-14 md:pt-14 ${dashed}`}>
            <ProductFaq />
          </div>

          {related && related.length > 0 && (
            <div className={`mt-12 pt-10 md:mt-16 md:pt-14 ${dashed}`}>
              <RelatedProducts related={related} />
            </div>
          )}
        </div>
      </div>

      {/* ---------- bar beli mobile ---------- */}
      <div
        aria-hidden={!showSticky || fsOpen}
        className={`fixed inset-x-0 bottom-0 z-50 border-t border-third/15 bg-white px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 shadow-[0_-4px_16px_rgba(0,0,0,0.06)] transition-transform duration-300 lg:hidden ${
          showSticky && !fsOpen ? "translate-y-0" : "translate-y-full"
        }`}
      >
        <div className="mx-auto flex max-w-[640px] items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[11px] text-third/55">{product.name}</p>
            <p className="text-[17px] font-black leading-tight text-third">{mainPriceText ?? "Tanya harga"}</p>
          </div>
          {waUrl && (
            <Link
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Tanya via WhatsApp"
              tabIndex={showSticky ? 0 : -1}
              className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-sm border border-third text-third"
            >
              <FaWhatsapp size={20} />
            </Link>
          )}
          <button
            onClick={() => {
              if (allVariantsSelected) handleAddToCart();
              else ctaRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
            }}
            tabIndex={showSticky ? 0 : -1}
            className="flex h-11 flex-shrink-0 items-center justify-center gap-2 rounded-sm bg-third px-4 text-[13px] font-bold text-white active:scale-[0.98]"
          >
            <ShoppingCart size={16} strokeWidth={2.5} />
            {allVariantsSelected ? cartLabel : "Pilih varian"}
          </button>
        </div>
      </div>
    </>
  );
}