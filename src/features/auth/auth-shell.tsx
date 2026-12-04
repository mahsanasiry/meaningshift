import Link from "next/link";
import type { ReactNode } from "react";
import { Logo, LogoMark } from "@/components/ui/logo";

type AuthShellProps = {
  title: string;
  description: string;
  children: ReactNode;
  footer: ReactNode;
};

export function AuthShell({ title, description, children, footer }: Readonly<AuthShellProps>) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-panel p-12 text-panel-foreground lg:flex">
        <Link href="/" aria-label="MeaningShift home" className="inline-flex w-fit">
          <Logo />
        </Link>
        <p className="relative max-w-md text-balance text-4xl font-semibold leading-[1.15] tracking-tight">
          Two versions of one claim. Possible differences, marked by kind. A person decides what
          they mean.
        </p>
        <p className="relative text-sm text-panel-foreground/70">
          For comparing a claim across languages and across republications.
        </p>
        <LogoMark className="pointer-events-none absolute -bottom-20 -end-20 size-[28rem] opacity-[0.12]" />
      </aside>
      <main id="main" className="flex items-center justify-center px-5 py-12 sm:px-8">
        <div className="w-full max-w-md">
          <Link href="/" aria-label="MeaningShift home" className="mb-10 inline-flex lg:hidden">
            <Logo />
          </Link>
          <h1 className="text-balance text-3xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-2 text-muted">{description}</p>
          <div className="mt-8">{children}</div>
          <p className="mt-8 text-sm text-muted">{footer}</p>
        </div>
      </main>
    </div>
  );
}
