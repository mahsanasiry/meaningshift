"use client";

import { usePathname, useRouter } from "next/navigation";
import { useTransition, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { SelectField } from "@/components/ui/select-field";
import { TextField } from "@/components/ui/text-field";
import { CATEGORY_LABELS } from "@/features/detection/categories";
import { DIFFERENCE_CATEGORIES } from "@/features/detection/types";
import { LANGUAGE_OPTIONS } from "@/lib/i18n/languages";
import { SORT_LABELS, STATUS_FILTER_LABELS } from "./filter-labels";
import {
  DEFAULT_PARAMS,
  PAIR_STATUSES,
  SORT_OPTIONS,
  buildHref,
  hasActiveFilters,
  withParams,
  type PairListParams,
  type SortOption,
} from "./list-params";
import type { DifferenceCategory, PairStatus } from "./schemas";

type PairFiltersProps = {
  params: PairListParams;
  // Written by the page and kept here so that screen readers hear it change.
  resultSummary: string;
};

const LANGUAGE_CHOICES = [{ value: "", label: "Any language" }, ...LANGUAGE_OPTIONS];
const SORT_CHOICES = SORT_OPTIONS.map((value) => ({ value, label: SORT_LABELS[value] }));

function CheckboxItem({
  label,
  checked,
  onChange,
}: Readonly<{ label: string; checked: boolean; onChange: (checked: boolean) => void }>) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-border bg-surface py-1.5 ps-3 pe-4 text-sm transition-colors hover:border-muted has-checked:border-accent has-checked:bg-accent-soft">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="accent-accent"
      />
      {label}
    </label>
  );
}

export function PairFilters({ params, resultSummary }: Readonly<PairFiltersProps>) {
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  function navigate(next: PairListParams) {
    startTransition(() => {
      router.push(buildHref(pathname, next));
    });
  }

  function change(changes: Partial<PairListParams>) {
    navigate(withParams(params, changes));
  }

  function toggleStatus(status: PairStatus, on: boolean) {
    const selected = on
      ? [...params.statuses, status]
      : params.statuses.filter((s) => s !== status);
    change({ statuses: PAIR_STATUSES.filter((candidate) => selected.includes(candidate)) });
  }

  function toggleCategory(category: DifferenceCategory, on: boolean) {
    const selected = on
      ? [...params.categories, category]
      : params.categories.filter((c) => c !== category);
    change({
      categories: DIFFERENCE_CATEGORIES.filter((candidate) => selected.includes(candidate)),
    });
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    change({ q: String(data.get("q") ?? "").trim() });
  }

  return (
    <form
      role="search"
      aria-label="Search and filter claim pairs"
      onSubmit={submitSearch}
      className="flex flex-col gap-5 rounded-xl border border-border bg-surface p-5"
    >
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-56 flex-1">
          <TextField
            key={params.q}
            label="Search"
            type="search"
            name="q"
            defaultValue={params.q}
            dir="auto"
            placeholder="Title, source or text"
          />
        </div>
        <Button type="submit">Search</Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label="Language"
          options={LANGUAGE_CHOICES}
          value={params.language}
          onChange={(event) => change({ language: event.target.value })}
        />
        <SelectField
          label="Sort by"
          options={SORT_CHOICES}
          value={params.sort}
          onChange={(event) => change({ sort: event.target.value as SortOption })}
        />
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-medium">Status</legend>
        <div className="flex flex-wrap gap-2">
          {PAIR_STATUSES.map((status) => (
            <CheckboxItem
              key={status}
              label={STATUS_FILTER_LABELS[status]}
              checked={params.statuses.includes(status)}
              onChange={(on) => toggleStatus(status, on)}
            />
          ))}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-medium">Kinds of difference flagged</legend>
        <div className="flex flex-wrap gap-2">
          {DIFFERENCE_CATEGORIES.map((category) => (
            <CheckboxItem
              key={category}
              label={CATEGORY_LABELS[category]}
              checked={params.categories.includes(category)}
              onChange={(on) => toggleCategory(category, on)}
            />
          ))}
        </div>
      </fieldset>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <CheckboxItem
          label="Only pairs I have not reviewed yet"
          checked={params.pending}
          onChange={(on) => change({ pending: on })}
        />
        {hasActiveFilters(params) ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate({ ...DEFAULT_PARAMS, sort: params.sort })}
          >
            Clear all filters
          </Button>
        ) : null}
      </div>

      <p role="status" aria-live="polite" className="text-sm text-muted">
        {isPending ? "Updating results…" : resultSummary}
      </p>
    </form>
  );
}
