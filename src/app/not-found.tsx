import Link from "next/link";
import { NavBar } from "@/components/nav-bar";

export default function NotFoundPage() {
  return (
    <div className="min-h-screen">
      <NavBar />
      <main className="mx-auto flex w-full max-w-xl flex-col px-4 py-16 sm:px-6">
        <h1 className="text-2xl font-semibold">Not found</h1>
        <p className="mt-2 text-sm text-black/70">The page you requested does not exist.</p>
        <Link href="/" className="mt-4 inline-flex w-fit rounded-md border border-black/10 px-4 py-2 text-sm font-medium hover:bg-black/5">
          Go home
        </Link>
      </main>
    </div>
  );
}
