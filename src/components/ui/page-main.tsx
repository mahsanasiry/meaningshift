import type { ReactNode } from "react";

export function PageMain({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <main
      id="main"
      className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-5 py-10 sm:px-8 sm:py-14"
    >
      {children}
    </main>
  );
}
