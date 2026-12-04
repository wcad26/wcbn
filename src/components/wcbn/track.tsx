import { TRACK_NAMES, type MembershipTrack } from "@/lib/fees";
import { cn } from "@/lib/utils";

export type TrackFilterValue = "all" | MembershipTrack;

const TRACK_BADGE: Record<MembershipTrack, string> = {
  entrepreneur: "border-primary/40 text-primary bg-primary/10",
  investor: "border-purple-500/40 text-purple-600 bg-purple-500/10",
  mentor: "border-amber-500/40 text-amber-700 bg-amber-500/10",
};

export function TrackBadge({ track, className }: { track: MembershipTrack; className?: string }) {
  const t = TRACK_NAMES[track];
  return (
    <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-semibold", TRACK_BADGE[track], className)}>
      <span aria-hidden>{t.icon}</span>
      {t.one}
    </span>
  );
}

const ALL_TRACKS: MembershipTrack[] = ["entrepreneur", "investor", "mentor"];

/** One track switch for every leadership page, so the three tracks read the same everywhere. */
export function TrackFilter({
  value,
  onChange,
  tracks = ALL_TRACKS,
  counts,
  allLabel = "All tracks",
}: {
  value: TrackFilterValue;
  onChange: (value: TrackFilterValue) => void;
  tracks?: MembershipTrack[];
  counts?: Partial<Record<TrackFilterValue, number>>;
  allLabel?: string;
}) {
  const options: { value: TrackFilterValue; label: string }[] = [
    { value: "all", label: allLabel },
    ...tracks.map((t) => ({ value: t as TrackFilterValue, label: `${TRACK_NAMES[t].icon} ${TRACK_NAMES[t].many}` })),
  ];
  return (
    <div role="group" aria-label="Filter by track" className="flex max-w-full items-center overflow-x-auto rounded-xl border border-border bg-muted/60 p-1 text-xs">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "whitespace-nowrap rounded-lg px-2.5 py-1 font-semibold transition-all",
            value === o.value ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {o.label}
          {counts?.[o.value] !== undefined && <span className="ml-1 opacity-70">{counts[o.value]}</span>}
        </button>
      ))}
    </div>
  );
}
