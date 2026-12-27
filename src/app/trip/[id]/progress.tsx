/** The course line of the first screen, now measured in money: the dot reaches land at 100 percent. */
export function Progress({ percent }: { percent: number }) {
  const at = 2.5 + percent * 0.835; // 86% is the coast, and the dot stays inside the box at 0
  const slide = "motion-safe:transition-all motion-safe:duration-300";
  return (
    <div aria-hidden dir="ltr" className="relative h-10 overflow-hidden rounded-md bg-strait">
      <div className="absolute inset-y-0 right-0 left-[86%] bg-sand" />
      <div className="absolute top-1/2 left-0 w-[86%] border-t-2 border-dashed border-deep" />
      <div className={`absolute top-1/2 left-0 h-1 -translate-y-1/2 bg-deep ${slide}`} style={{ width: `${at}%` }} />
      <div
        className={`absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-starboard ${slide}`}
        style={{ left: `${at}%` }}
      />
    </div>
  );
}
