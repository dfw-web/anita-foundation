import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
      <h1 className="text-[2rem] sm:text-4xl">Page not found</h1>
      <p className="mt-4 text-lg">Sorry, we could not find that page.</p>
      <Link href="/" className="btn mt-8">
        Go to the home page
      </Link>
    </div>
  );
}
