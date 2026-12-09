import { formatDateTime } from "@/lib/utils/format-date-time";
import { describeHistoryEvent } from "./logic";
import type { HistoryEvent } from "./schemas";

type PairHistoryProps = {
  events: readonly HistoryEvent[];
  names: ReadonlyMap<string, string>;
  flagNumbers: ReadonlyMap<string, number>;
};

export function PairHistory({ events, names, flagNumbers }: Readonly<PairHistoryProps>) {
  if (events.length === 0) {
    return <p className="text-muted">Nothing has happened to this pair yet.</p>;
  }

  return (
    <ol className="flex flex-col">
      {events.map((event) => {
        const { title, reason } = describeHistoryEvent(event, names, flagNumbers);
        return (
          <li
            key={event.id}
            className="relative border-s border-border pb-6 ps-6 last:pb-0 before:absolute before:-start-1.5 before:top-1.5 before:size-3 before:rounded-full before:border-2 before:border-background before:bg-accent"
          >
            <p dir="auto" className="font-medium">
              {title}
            </p>
            <p className="text-sm text-muted">{formatDateTime(event.occurredAt)}</p>
            {reason ? (
              <p dir="auto" className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">
                {reason}
              </p>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
