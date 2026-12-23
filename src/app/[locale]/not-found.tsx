import { Link } from "@/i18n/navigation";

export default function NotFoundPage() {
  return (
    <section className="flex min-h-[75vh] flex-col items-center justify-center bg-brand-charcoal px-6 text-center text-brand-white">
      <span className="rounded-full border border-brand-orange/40 bg-brand-orange/15 px-4 py-1 text-xs font-semibold tracking-widest text-brand-orange uppercase">
        404
      </span>
      <h1 className="font-display-active mt-5 text-4xl font-bold sm:text-6xl">
        Page Not Found
      </h1>
      <Link
        href="/"
        className="mt-8 inline-flex items-center rounded-full bg-brand-electric px-6 py-3 text-xs font-semibold text-brand-white transition-colors hover:bg-brand-orange"
      >
        Return to Studio Home
      </Link>
    </section>
  );
}
