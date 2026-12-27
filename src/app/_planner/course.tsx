// The course from today to the departure date. Land starts on the day of departure,
// so savings that arrive late are drawn past the coast. The sentence next to it says the same in words.

const LAND_MIN_PCT = 14;

function Label({ at, children }: { at: number; children: string }) {
  const side = at > 50 ? { right: `${100 - at}%` } : { left: `${at}%` };
  return (
    <span dir="auto" className="absolute whitespace-nowrap" style={side}>
      {children}
    </span>
  );
}

export function Course(props: { daysLeft: number; daysToReach: number; departLabel: string; reachLabel: string }) {
  const scale = (100 - LAND_MIN_PCT) / Math.max(props.daysLeft, props.daysToReach);
  const coast = props.daysLeft * scale;
  const arrival = props.daysToReach * scale;
  const late = props.daysToReach > props.daysLeft;
  const slide = "motion-safe:transition-all motion-safe:duration-300";

  return (
    <div aria-hidden dir="ltr" className="flex flex-col gap-1">
      <div className="relative h-6">
        <Label at={coast}>{props.departLabel}</Label>
      </div>
      <div className="relative h-10 overflow-hidden rounded-md bg-strait">
        <div className={`absolute inset-y-0 right-0 bg-sand ${slide}`} style={{ left: `${coast}%` }} />
        <div
          className={`absolute top-1/2 left-0 border-t-2 border-dashed border-deep ${slide}`}
          style={{ width: `${arrival}%` }}
        />
        <div
          className={`absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white ${slide} ${late ? "bg-port" : "bg-starboard"}`}
          style={{ left: `${arrival}%` }}
        />
      </div>
      <div className="relative h-6">
        <Label at={arrival}>{props.reachLabel}</Label>
      </div>
    </div>
  );
}
