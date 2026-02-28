import Link from "next/link";
import { NavBar } from "@/components/nav-bar";
import { loginAction } from "@/lib/actions";

const errorMap: Record<string, string> = {
  invalid_input: "Please check your email and password format.",
  invalid_credentials: "Incorrect email or password.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const message = params.error ? errorMap[params.error] : undefined;

  return (
    <div className="min-h-screen">
      <NavBar />
      <main className="mx-auto flex w-full max-w-md flex-col px-4 py-12 sm:px-6">
        <h1 className="text-2xl font-semibold">Log in</h1>
        <p className="mt-2 text-sm text-black/70">Welcome back. Continue your music diary.</p>

        <form action={loginAction} className="mt-6 space-y-4 rounded-xl border border-black/10 p-5">
          <label className="block text-sm">
            <span className="mb-1 block font-medium">Email</span>
            <input
              name="email"
              type="email"
              required
              className="w-full rounded-md border border-black/15 px-3 py-2 outline-none focus:border-black/40"
            />
          </label>

          <label className="block text-sm">
            <span className="mb-1 block font-medium">Password</span>
            <input
              name="password"
              type="password"
              required
              minLength={8}
              className="w-full rounded-md border border-black/15 px-3 py-2 outline-none focus:border-black/40"
            />
          </label>

          {message ? <p className="text-sm text-red-600">{message}</p> : null}

          <button type="submit" className="w-full rounded-md border border-black/10 px-4 py-2 font-medium hover:bg-black/5">
            Log in
          </button>
        </form>

        <p className="mt-4 text-sm text-black/70">
          New here?{" "}
          <Link href="/register" className="font-medium hover:underline">
            Create an account
          </Link>
        </p>
      </main>
    </div>
  );
}
