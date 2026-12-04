import Link from "next/link";
import { redirect } from "next/navigation";
import { buttonClasses } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";
import { hasSession } from "@/features/auth/session";
import { CategoryLedger } from "@/features/marketing/category-ledger";
import { Specimen } from "@/features/marketing/specimen";

// Signed-in visitors are sent to the app, so it is dynamic.
export const dynamic = "force-dynamic";

export default async function LandingPage() {
  let signedIn = false;
  try {
    signedIn = await hasSession();
  } catch {
    // If the check fails the page should still load, as for a visitor who is not signed in.
    signedIn = false;
  }
  if (signedIn) {
    redirect("/workspaces");
  }

  return (
    <div className="min-h-screen">
      <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
        <Link href="/" aria-label="MeaningShift home">
          <Logo />
        </Link>
        <nav aria-label="Account" className="flex items-center gap-2">
          <Link href="/login" className={buttonClasses({ variant: "ghost", size: "sm" })}>
            Sign in
          </Link>
          <Link href="/signup" className={buttonClasses({ size: "sm" })}>
            Create account
          </Link>
        </nav>
      </header>

      <main id="main">
        <section className="mx-auto grid max-w-6xl gap-14 px-5 pb-20 pt-12 sm:px-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-center lg:gap-16 lg:pt-20">
          <div className="flex flex-col gap-7">
            <h1 className="text-balance text-5xl font-semibold leading-[1.05] tracking-tight sm:text-6xl">
              Find where the meaning{" "}
              <span className="rounded-[4px] bg-mark-date px-1.5 box-decoration-clone">moved</span>.
            </h1>
            <p className="max-w-prose text-lg leading-relaxed text-muted">
              Put two versions of a claim side by side, across languages or after a repost, and see
              what changed in the numbers, dates, conditions, certainty and sourcing. You decide
              what the difference means.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/signup" className={buttonClasses()}>
                Create an account
              </Link>
              <Link href="/login" className={buttonClasses({ variant: "secondary" })}>
                Sign in
              </Link>
            </div>
          </div>
          <Specimen />
        </section>

        <section aria-labelledby="kinds" className="border-t border-border bg-surface">
          <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
            <h2
              id="kinds"
              className="max-w-2xl text-balance text-3xl font-semibold tracking-tight sm:text-4xl"
            >
              Six kinds of difference, six kinds of mark
            </h2>
            <p className="mt-4 max-w-prose text-muted">
              Each kind is drawn with its own line as well as its own colour, so the marks stay
              readable in print and for readers who do not see colour well.
            </p>
            <div className="mt-12">
              <CategoryLedger />
            </div>
          </div>
        </section>

        <section aria-labelledby="principle" className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
          <div className="grid gap-10 lg:grid-cols-2">
            <div>
              <h2
                id="principle"
                className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl"
              >
                Suggestions, never verdicts
              </h2>
              <p className="mt-4 max-w-prose leading-relaxed text-muted">
                MeaningShift marks passages a reviewer may want to look at. It never says a claim is
                true or false, and a passage without a mark can still differ in meaning.
              </p>
            </div>
            <div>
              <h2 className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
                English and Persian, each in its own direction
              </h2>
              <p className="mt-3 max-w-prose leading-relaxed text-muted">
                Right-to-left text is laid out right to left. Persian digits, Persian months and the
                Persian calendar are read as such, so a date written in one language is compared
                with the same date in the other.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <p className="mx-auto max-w-6xl px-5 py-8 text-sm text-muted sm:px-8">
          MeaningShift is a research instrument for comparing versions of a claim.
        </p>
      </footer>
    </div>
  );
}
