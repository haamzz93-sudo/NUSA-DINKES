"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="id">
      <body className="min-h-screen flex items-center justify-center bg-[#f5f6f7] text-[#171717] p-4 font-sans">
        <div className="max-w-md w-full p-8 rounded-3xl bg-white border border-[#e7e9eb] shadow-xl text-center space-y-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#e03153]">
            NUSA Sehati • Pemeliharaan Sistem
          </p>
          <h1 className="text-xl font-extrabold">Sistem Sedang Diperbarui</h1>
          <p className="text-xs text-[#7a868c] leading-relaxed">
            Mohon tunggu beberapa saat, pembaruan patch atau pemulihan layanan sedang berlangsung.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            className="px-5 py-2.5 rounded-full bg-[#171717] text-white text-xs font-bold"
          >
            Muat Ulang Halaman
          </button>
        </div>
      </body>
    </html>
  );
}
