import Link from "next/link";

export default function NotFound() {
  return (
    <section className="flex min-h-[70vh] items-center pt-24">
      <div className="container-x text-center">
        <p className="font-display text-7xl font-bold text-azure/30 sm:text-9xl">404</p>
        <h1 className="mt-4 text-3xl font-bold text-ink">Page not found</h1>
        <p className="mx-auto mt-3 max-w-md text-muted">
          The page you are looking for does not exist or has moved.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/" className="btn-primary">
            Back to Home
          </Link>
          <Link href="/services" className="btn-outline">
            Explore Solutions
          </Link>
        </div>
      </div>
    </section>
  );
}
