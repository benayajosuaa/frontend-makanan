"use client";
import { FormEvent, useState } from "react";
import { anton, lilita, patrick } from "@/components/font/font";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { send, RecordData, ApiError, retryAfterMs } from "@/lib/api";
import { ErrorMessage } from "./common";
import { useSession } from "./session";
export default function AuthForm({ register = false }: { register?: boolean }) {
  const router = useRouter(),
    session = useSession();
  const [step, setStep] = useState(register ? "register" : "login"),
    [email, setEmail] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<unknown>(),
    [message, setMessage] = useState(""),
    [resendAt, setResendAt] = useState(0);
  async function openSession() {
    const me = await session.refresh();
    if (!me)
      throw new Error(
        "Sesi belum tersedia. Pastikan browser mengizinkan cookie lalu coba masuk kembali.",
      );
    const next =
      new URLSearchParams(window.location.search).get("next") || "/menu";
    const safeNext =
      ["/menu", "/keranjang", "/pesanan"].includes(next) ||
      /^\/pesanan\/[a-zA-Z0-9_-]+$/.test(next)
        ? next
        : "/menu";
    router.push(me.role === "admin" ? "/dashboard" : safeNext);
    router.refresh();
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError(undefined);
    setMessage("");
    try {
      const body: RecordData = Object.fromEntries(form.entries());
      if (step === "otp") {
        await send("/auth/verify-otp", { email, otp: String(body.otp) });
        setStep("login");
        setMessage("Email terverifikasi. Silakan masuk.");
      } else if (step === "register") {
        const passwordBytes = new TextEncoder().encode(body.password).length;
        if (passwordBytes < 8 || passwordBytes > 72) throw new Error("Password harus berukuran 8–72 byte.");
        if (body.password !== body.password_confirmation) throw new Error("Konfirmasi password harus sama.");
        setEmail(String(body.email).trim());
        await send("/auth/register", body);
        setResendAt(Date.now() + 60_000);
        setStep("otp");
        setMessage("Masukkan OTP yang dikirim ke email Anda.");
      } else {
        await send("/auth/login", body);
        await openSession();
      }
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  async function resend() {
    if (busy) return;
    if (Date.now() < resendAt) {
      setMessage(
        `Tunggu ${Math.ceil((resendAt - Date.now()) / 1000)} detik sebelum mengirim ulang.`,
      );
      return;
    }
    setBusy(true);
    setError(undefined);
    try {
      await send("/auth/resend-otp", { email });
      setResendAt(Date.now() + 60_000);
      setMessage("OTP telah dikirim ulang.");
    } catch (e) {
      if (e instanceof ApiError && e.status === 429)
        setResendAt(
          Date.now() +
            (retryAfterMs(e.retryAfter) ||
              Number(e.details?.retry_after_seconds || 60) * 1000),
        );
      setError(e);
    } finally {
      setBusy(false);
    }
  }
  const inputClass =
    "w-full rounded-lg border-2 border-[#714521]/40 bg-transparent text-[#714521] px-5 py-3 placeholder:text-[#714521]/50 transition-colors focus:outline-none focus:border-[#714521] focus:ring-2 focus:ring-[#714521]/20";
  const buttonClass =
    "inline-flex items-center justify-center cursor-pointer rounded-full border-2 border-[#714521] bg-[#FFF5E7] text-[#714521] px-6 py-2 sm:px-10 max-xl:min-h-11 max-xl:max-w-full text-sm font-bold tracking-wide shadow-[3px_4px_0_0_#714521] transition-all duration-150 hover:bg-[#F5E5D0] active:translate-x-0.75 active:translate-y-1 active:shadow-none focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-[#714521] disabled:opacity-50 disabled:cursor-not-allowed";
  const ornament = (
    <div className="basis-4/10 h-screen w-auto max-xl:relative max-xl:h-auto max-xl:min-w-0 max-md:h-48 max-md:basis-auto max-md:shrink-0">
      <img
        src={register ? "/asset/ornamen2.png" : "/asset/ornamen.png"}
        className="h-screen w-screen object-cover max-xl:absolute max-xl:inset-0 max-xl:h-full max-xl:w-full"
        alt=""
      />
    </div>
  );
  const emailField = (
    <div className="flex flex-col gap-y-2">
      <label htmlFor="email" className={`${anton.className} text-lg`}>
        Email
      </label>
      <input
        id="email"
        type="email"
        name="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
        autoComplete="email"
        placeholder={
          register
            ? "yoel.sungkono@kamar320.com"
            : "benaya@makanan.kamar320.com"
        }
        className={inputClass}
      />
    </div>
  );
  return (
    <div className={patrick.className}>
      <main className="h-screen w-screen bg-amber-200 text-[#714521] flex flex-row max-xl:h-auto max-xl:min-h-dvh max-xl:w-full max-md:flex-col">
        {!register && ornament}
        <div className="basis-6/10 bg-[#FFF5E7] max-xl:min-w-0 max-xl:min-h-dvh max-md:basis-auto">
          <div className="p-20 max-xl:p-10 max-sm:px-6">
            <form
              key={step}
              onSubmit={submit}
              className="flex flex-col gap-y-10 max-xl:gap-y-8"
              aria-busy={busy}
            >
              <div>
                <Link href="/" aria-label="Beranda">
                  <img
                    src="/logo/icon_makanan_coklat.png"
                    className="h-15 w-auto"
                    alt="Makanan"
                  />
                </Link>
              </div>
              <div className={lilita.className}>
                <h1 className="text-4xl max-sm:text-3xl">
                  {step === "otp"
                    ? "VERIFIKASI EMAILMU!"
                    : step === "register"
                      ? "JADILAH BAGIAN DARI KAMI!"
                      : "MASUK YUK!"}
                </h1>
              </div>
              {(Boolean(error) || message) && (
                <div className="space-y-3">
                  <ErrorMessage error={error} />
                  {message && <p role="status">{message}</p>}
                </div>
              )}
              <div className="flex flex-col gap-y-5">
                {step === "otp" ? (
                  <div className="flex flex-col gap-y-2">
                    <label
                      htmlFor="otp"
                      className={`${anton.className} text-lg`}
                    >
                      Kode OTP
                    </label>
                    <input
                      id="otp"
                      name="otp"
                      inputMode="numeric"
                      pattern="[0-9]{6}"
                      maxLength={6}
                      required
                      autoComplete="one-time-code"
                      placeholder="Masukkan 6 digit OTP"
                      className={inputClass}
                    />
                    <button
                      type="button"
                      disabled={busy}
                      onClick={resend}
                      className="self-start underline disabled:opacity-50"
                    >
                      Kirim ulang OTP
                    </button>
                  </div>
                ) : (
                  <>
                    {step === "register" ? (
                      <div className="grid w-full grid-cols-2 gap-x-4 max-sm:grid-cols-1 max-sm:gap-y-5">
                        <div className="flex flex-col gap-y-2">
                          <label
                            htmlFor="name"
                            className={`${anton.className} text-lg`}
                          >
                            Nama
                          </label>
                          <input
                            id="name"
                            name="name"
                            required
                            maxLength={150}
                            autoComplete="name"
                            placeholder="Yoel Sungkono"
                            className={inputClass}
                          />
                        </div>
                        {emailField}
                      </div>
                    ) : (
                      emailField
                    )}
                    <div className="flex flex-col gap-y-2">
                      <label
                        htmlFor="password"
                        className={`${anton.className} text-lg`}
                      >
                        Password
                      </label>
                      <input
                        id="password"
                        name="password"
                        type="password"
                        required
                        minLength={1}
                        maxLength={128}
                        autoComplete={
                          step === "register"
                            ? "new-password"
                            : "current-password"
                        }
                        placeholder="Kucing1ndomar3t!"
                        className={inputClass}
                      />
                    </div>
                    {step === "register" && (
                      <div className="flex flex-col gap-y-2">
                        <label
                          htmlFor="password_confirmation"
                          className={`${anton.className} text-lg`}
                        >
                          Ketik Ulang Password
                        </label>
                        <input
                          id="password_confirmation"
                          type="password"
                          name="password_confirmation"
                          required
                          minLength={1}
                          maxLength={128}
                          autoComplete="new-password"
                          placeholder="Kucing1ndomar3t!"
                          className={inputClass}
                        />
                      </div>
                    )}
                  </>
                )}
              </div>
              <div>
                <div>
                  <Link
                    href={register ? "/login" : "/register"}
                    className="opacity-80 max-xl:inline-flex max-xl:min-h-11 max-xl:flex-wrap max-xl:items-center max-xl:gap-x-1"
                  >
                    <span className="underline">
                      {register ? "Sudah punya akun" : "Belum punya akun"}
                    </span>
                    {register ? " ? masuk saja !" : " ? daftar dulu yuk !"}
                  </Link>
                </div>
                <div className="flex justify-end">
                  <button type="submit" disabled={busy} className={buttonClass}>
                    {busy
                      ? "MEMPROSES…"
                      : step === "otp"
                        ? "VERIFIKASI"
                        : step === "register"
                          ? "DAFTAR"
                          : "MASUK"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
        {register && ornament}
      </main>
    </div>
  );
}
