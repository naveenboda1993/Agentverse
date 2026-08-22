export default function ServicesLoading() {
  return (
    <div className="bg-mist pb-14 pt-32">
      <div className="container-x">
        <div className="mb-4 h-6 w-24 animate-pulse rounded-full bg-line" />
        <div className="h-10 w-72 animate-pulse rounded-lg bg-line" />
        <div className="mt-4 h-5 w-96 animate-pulse rounded bg-line" />
      </div>
      <div className="section pt-12">
        <div className="container-x grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="rounded-2xl border border-line bg-white p-7">
              <div className="h-10 w-10 animate-pulse rounded-lg bg-line" />
              <div className="mt-4 h-5 w-32 animate-pulse rounded bg-line" />
              <div className="mt-2 h-4 w-full animate-pulse rounded bg-line" />
              <div className="mt-1 h-4 w-2/3 animate-pulse rounded bg-line" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
