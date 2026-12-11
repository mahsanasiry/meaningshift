import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";
import { buildHref, type PairListParams } from "./list-params";

type PairPaginationProps = {
  pathname: string;
  params: PairListParams;
  page: number;
  pageCount: number;
};

export function PairPagination({
  pathname,
  params,
  page,
  pageCount,
}: Readonly<PairPaginationProps>) {
  if (pageCount <= 1) {
    return null;
  }

  const hrefFor = (target: number) => buildHref(pathname, { ...params, page: target });
  const disabled = "pointer-events-none opacity-50";

  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-4">
      {page > 1 ? (
        <Link
          href={hrefFor(page - 1)}
          rel="prev"
          className={buttonClasses({ variant: "secondary", size: "sm" })}
        >
          Previous
        </Link>
      ) : (
        <span
          aria-disabled="true"
          className={`${buttonClasses({ variant: "secondary", size: "sm" })} ${disabled}`}
        >
          Previous
        </span>
      )}
      <p className="text-sm text-muted">
        Page {page} of {pageCount}
      </p>
      {page < pageCount ? (
        <Link
          href={hrefFor(page + 1)}
          rel="next"
          className={buttonClasses({ variant: "secondary", size: "sm" })}
        >
          Next
        </Link>
      ) : (
        <span
          aria-disabled="true"
          className={`${buttonClasses({ variant: "secondary", size: "sm" })} ${disabled}`}
        >
          Next
        </span>
      )}
    </nav>
  );
}
