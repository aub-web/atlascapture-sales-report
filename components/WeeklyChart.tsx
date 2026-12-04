type Week = {
  id: string;
  label: string;
  ordinal: number;
  partial: boolean;
  hoursPerDevicePerDay: number;
};

/** Grouped bars, Direct against External, with the target as a rule across the
 *  top. The empty space above the bars is the point of the chart. */
export default function WeeklyChart({
  direct,
  external,
  target,
}: {
  direct: Week[];
  external: Week[];
  target: number;
}) {
  const weeks = direct.length ? direct : external;
  if (!weeks.length) return null;

  const W = 760;
  const H = 292;
  const left = 54;
  const right = 740;
  const base = 244;
  const top = 24;
  const span = base - top;

  const y = (v: number) => base - (v / target) * span;
  const group = (right - left) / weeks.length;
  const barW = Math.min(38, group / 2.6);
  const gap = 10;

  const ticks = [0, target / 3, (target * 2) / 3, target].map((v) => ({ v, y: y(v) }));

  const series = [
    { rows: direct, fill: "var(--c-direct)", dx: -(barW + gap / 2) },
    { rows: external, fill: "var(--c-external)", dx: gap / 2 },
  ];

  const centre = (i: number) => left + group * (i + 0.5);

  return (
    <figure className="m-0 flex flex-col gap-2.5 rounded-[10px] border border-[var(--line)] bg-[var(--surface)] px-4.5 py-4">
      <figcaption className="font-[family-name:var(--font-display)] text-[13.5px] font-semibold">
        Hours per device per day, by week — against the {target.toFixed(1)}-hour target
      </figcaption>

      <div className="flex flex-wrap gap-3.5 text-[12.5px] text-[var(--muted)]">
        <span className="inline-flex items-center gap-1.5">
          <i className="inline-block h-2.5 w-2.5 rounded-[2px] bg-[var(--c-direct)]" />
          Direct (SDR)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <i className="inline-block h-2.5 w-2.5 rounded-[2px] bg-[var(--c-external)]" />
          External (partner)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <i className="inline-block w-3.5 border-t-2 border-dashed border-[var(--muted)]" />
          Target, {target.toFixed(1)}
        </span>
      </div>

      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="block h-auto w-full min-w-[560px]"
          role="img"
          aria-label={`Grouped bar chart of hours per device per day by week. Direct: ${direct
            .map((w) => w.hoursPerDevicePerDay.toFixed(1))
            .join(", ")}. External: ${external
            .map((w) => w.hoursPerDevicePerDay.toFixed(1))
            .join(", ")}. Both run below the ${target}-hour target every week.`}
        >
          {ticks.slice(0, -1).map((t) => (
            <line
              key={t.v}
              x1={left}
              y1={t.y}
              x2={right}
              y2={t.y}
              stroke="var(--line)"
              strokeWidth={1}
            />
          ))}
          <line
            x1={left}
            y1={top}
            x2={right}
            y2={top}
            stroke="var(--muted)"
            strokeWidth={1.5}
            strokeDasharray="5 4"
          />
          {ticks.map((t) => (
            <text
              key={`l${t.v}`}
              x={left - 8}
              y={t.y + 4}
              textAnchor="end"
              className="tabular"
              fontSize={11.5}
              fill="var(--muted)"
            >
              {Number.isInteger(t.v) ? t.v : t.v.toFixed(1)}
            </text>
          ))}

          {series.map((s, si) =>
            s.rows.map((w, i) => {
              const h = Math.max(base - y(w.hoursPerDevicePerDay), 1);
              const x = centre(i) + s.dx;
              return (
                <g key={`${si}-${w.id}`}>
                  <rect x={x} y={base - h} width={barW} height={h} fill={s.fill} />
                  <text
                    x={x + barW / 2}
                    y={base - h - 6}
                    textAnchor="middle"
                    className="tabular"
                    fontSize={12}
                    fontWeight={600}
                    fill="var(--ink)"
                  >
                    {w.hoursPerDevicePerDay.toFixed(1)}
                  </text>
                </g>
              );
            }),
          )}

          {weeks.map((w, i) => (
            <g key={`x${w.id}`}>
              <text
                x={centre(i)}
                y={base + 20}
                textAnchor="middle"
                fontSize={11.5}
                fill="var(--muted)"
              >
                {w.label}
              </text>
              {w.partial ? (
                <text
                  x={centre(i)}
                  y={base + 34}
                  textAnchor="middle"
                  fontSize={10.5}
                  fontStyle="italic"
                  fill="var(--muted)"
                >
                  partial week
                </text>
              ) : null}
            </g>
          ))}
        </svg>
      </div>
    </figure>
  );
}
