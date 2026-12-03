"use client";
import { useState } from "react";
import Link from "next/link";
import { ApiImage, ErrorMessage, Pager, useApi } from "./common";
import { RecordData, rupiah, imageUrl } from "@/lib/api";
import NavigationBar from "@/components/navbar";
import Footer from "@/components/footer";
export function PublicSection({
  resource,
  title,
  variant = "default",
}: {
  resource: string;
  title: string;
  variant?: "default" | "about";
}) {
  const [page, setPage] = useState(1),
    [score, setScore] = useState("");
  const r = useApi<RecordData[] | RecordData>(
    `/${resource}?page=${page}&per_page=12${score ? `&score=${score}` : ""}`,
  );
  const rows: RecordData[] = Array.isArray(r.data)
    ? r.data
    : r.data
      ? [r.data]
      : [];
  if (variant === "about") {
    const story = rows[0];
    return (
      <>
        <AboutStoryHero
          key={story?.image?.url || "original"}
          image={story?.image}
        />
        <section
          aria-label={story?.title || title}
          className="p-20 text-[#714521] max-xl:px-10 max-xl:py-14 max-sm:px-6"
        >
          <ErrorMessage error={r.error} />
          {r.loading ? (
            <p role="status" className="text-2xl">
              Memuat cerita…
            </p>
          ) : !r.error && !story ? (
            <p className="text-2xl">Cerita belum dipublikasikan.</p>
          ) : (
            story && (
              <div className="space-y-8 text-3xl max-xl:text-2xl max-sm:text-xl max-xl:wrap-anywhere">
                {story.paragraphs?.map((paragraph: string, index: number) => (
                  <p key={index} className="whitespace-pre-wrap">
                    {paragraph}
                  </p>
                ))}
              </div>
            )
          )}
        </section>
      </>
    );
  }
  return (
    <section className="api-shell">
      <h2>{title}</h2>
      {resource === "ratings" && (
        <label>
          Skor
          <select
            value={score}
            onChange={(e) => {
              setScore(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Semua</option>
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
      )}
      <ErrorMessage error={r.error} />
      {r.loading ? (
        <p>Memuat…</p>
      ) : !r.error && !rows.length ? (
        <p>
          {resource === "stories/current"
            ? "Cerita belum dipublikasikan."
            : "Belum ada data."}
        </p>
      ) : (
        <div className="grid gap-6">
          {rows.map((item, i) => (
            <article key={item.id || i} className="api-card">
              {item.image && <ApiImage image={item.image} />}
              <h2>
                {item.title ||
                  item.question ||
                  item.display_name ||
                  item.customer_name}
              </h2>
              {item.subtitle && <p>{item.subtitle}</p>}
              {item.answer && (
                <p className="whitespace-pre-wrap">{item.answer}</p>
              )}
              {item.paragraphs?.map((p: string, j: number) => (
                <p key={j} className="my-3 whitespace-pre-wrap">
                  {p}
                </p>
              ))}
              {item.score && (
                <p>
                  {item.score}/5 — {item.comment}
                </p>
              )}
              {item.button_url?.startsWith("/") &&
                !item.button_url.startsWith("//") && (
                  <Link href={item.button_url}>{item.button_label}</Link>
                )}
            </article>
          ))}
        </div>
      )}
      {r.meta && <Pager page={page} meta={r.meta} onChange={setPage} />}
    </section>
  );
}
function AboutStoryHero({ image }: { image?: RecordData }) {
  const [failed, setFailed] = useState(false);
  const source = imageUrl(image?.url) || "/asset/rumahmakanan3.png";
  const heroClass =
    "w-screen h-140 object-cover object-[center_10%] max-xl:w-full max-md:h-100 max-md:pt-28";
  return failed ? (
    <div
      className={`${heroClass} flex items-center justify-center bg-[#f9ead4] text-[#714521]`}
    >
      Gambar belum tersedia
    </div>
  ) : (
    <img
      src={source}
      alt={image?.alt || "Rumah Makanan"}
      className={heroClass}
      onError={() => setFailed(true)}
    />
  );
}
export function MenuCatalog() {
  const [page, setPage] = useState(1),
    [q, setQ] = useState(""),
    [category, setCategory] = useState(""),
    [message, setMessage] = useState("");
  const r = useApi<RecordData[]>(
    `/menus?${new URLSearchParams({ page: String(page), per_page: "12", q, ...(category ? { category } : {}) })}`,
  );
  function add(item: RecordData) {
    try {
      const cart = JSON.parse(
        localStorage.getItem("makanan-cart") || "[]",
      ) as RecordData[];
      const existing = cart.find((v) => v.menu_id === item.id);
      if (existing) existing.quantity = Math.min(99, existing.quantity + 1);
      else cart.push({ menu_id: item.id, quantity: 1, name: item.name });
      localStorage.setItem("makanan-cart", JSON.stringify(cart));
      setMessage(`${item.name} ditambahkan ke keranjang.`);
    } catch {
      setMessage("Keranjang tidak dapat disimpan di browser.");
    }
  }
  return (
    <>
      <NavigationBar />
      <main className="api-shell">
        <h1>Makanan Kami</h1>
        <div className="flex flex-wrap items-end gap-4">
          <label>
            Cari menu
            <input
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
            />
          </label>
          <label>
            Kategori
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Semua</option>
              <option value="makanan">Makanan</option>
              <option value="minuman">Minuman</option>
            </select>
          </label>
          <Link className="api-button menu-cart-link" href="/keranjang">
            Lihat keranjang
          </Link>
        </div>
        <p role="status">{message}</p>
        <ErrorMessage error={r.error} />
        {r.loading ? (
          <p>Memuat menu…</p>
        ) : !r.error && !r.data?.length ? (
          <p>Menu belum tersedia.</p>
        ) : (
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6 my-6">
            {r.data?.map((item) => (
              <article key={item.id} className="api-card">
                <ApiImage image={item.image} fallback={item.name} />
                <h2>{item.name}</h2>
                <p>{item.description}</p>
                <p>{rupiah(item.price)}</p>
                {!item.is_available && <strong>Habis</strong>}
                <button disabled={!item.is_available} onClick={() => add(item)}>
                  Tambah ke keranjang
                </button>
              </article>
            ))}
          </div>
        )}
        <Pager page={page} meta={r.meta} onChange={setPage} />
      </main>
      <Footer />
    </>
  );
}
