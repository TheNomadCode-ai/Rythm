import Link from "next/link";
import { Music2 } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { logoutAction } from "@/lib/actions";

export async function NavBar() {
  const user = await getCurrentUser();

  return (
    <header className="sticky top-0 z-30 border-b border-black/10 bg-background/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2 text-sm font-semibold sm:text-base">
          <Music2 className="h-5 w-5" />
          Rythm
        </Link>

        <nav className="flex items-center gap-2 text-sm">
          <Link href="/search" className="rounded-md px-3 py-2 hover:bg-black/5">
            Search
          </Link>
          {user ? (
            <>
              <Link href={`/u/${user.username}`} className="rounded-md px-3 py-2 hover:bg-black/5">
                @{user.username}
              </Link>
              <form action={logoutAction}>
                <button
                  type="submit"
                  className="rounded-md border border-black/10 px-3 py-2 font-medium hover:bg-black/5"
                >
                  Log out
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className="rounded-md px-3 py-2 hover:bg-black/5">
                Log in
              </Link>
              <Link href="/register" className="rounded-md border border-black/10 px-3 py-2 font-medium hover:bg-black/5">
                Sign up
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
