import Link from "next/link";

export default function GlobalNotFound() {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col items-center justify-center bg-[#181A21] px-6 text-center font-sans text-white">
        <span className="rounded-full border border-[#F77635]/40 bg-[#F77635]/15 px-4 py-1 text-xs font-semibold tracking-widest text-[#F77635] uppercase">
          404
        </span>
        <h1 className="mt-5 text-4xl font-bold sm:text-6xl">Page Not Found</h1>
        <p className="mt-3 max-w-md text-sm text-white/70">
          The page you are looking for does not exist or has been moved.
        </p>
        <Link
          href="/en/"
          className="mt-8 inline-flex items-center rounded-full bg-[#1E8BFC] px-6 py-3 text-xs font-semibold text-white transition-colors hover:bg-[#F77635]"
        >
          Return to Mustafa Kamshka Studio
        </Link>
      </body>
    </html>
  );
}
