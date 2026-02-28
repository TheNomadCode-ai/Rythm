import Link from "next/link";
import { NavBar } from "@/components/nav-bar";
import { registerAction } from "@/lib/actions";

const errorMap: Record<string, string> = {
  invalid_input: "Use a valid email, username, and password.",
  account_exists: "An account with this email or username already exists.",
};

export default async function RegisterPage({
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
        <h1 className="text-2xl font-semibold">Create account</h1>
        <p className="mt-2 text-sm text-black/70">Start your social music diary in under a minute.</p>

        <form action={registerAction} className="mt-6 space-y-4 rounded-xl border border-black/10 p-5">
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
            <span className="mb-1 block font-medium">Username</span>
            <input
              name="username"
              required
              minLength={3}
              maxLength={25}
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
            Sign up
          </button>
        </form>

        <p className="mt-4 text-sm text-black/70">
          Already have an account?{" "}
          <Link href="/login" className="font-medium hover:underline">
            Log in
          </Link>
        </p>
      </main>
    </div>
  );
}
