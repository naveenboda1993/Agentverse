"use client";

import Link from "next/link";

export default function ErrorPage(props: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { reset } = props;
  return (
    <section className="flex min-h-[70vh] items-center pt-24">
      <div className="container-x text-center">
        <p className="font-display text-6xl font-bold text-azure/30 sm:text-8xl">500</p>
        <h1 className="mt-4 text-3xl font-bold text-ink">Something went wrong</h1>
        <p className="mx-auto mt-3 max-w-md text-muted">
          We are sorry about that. Please try again or return to the homepage.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <button type="button" onClick={reset} className="btn-primary">
            Try again
          </button>
          <Link href="/" className="btn-outline">
            Back to Home
          </Link>
        </div>
      </div>
    </section>
  );
}
