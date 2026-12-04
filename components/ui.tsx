import type { ReactNode } from "react";

export function Wrap({ children }: { children: ReactNode }) {
  return (
    <div
      className="mx-auto flex max-w-[1400px] flex-col gap-4 pt-6 pb-10"
      style={{
        paddingLeft: "max(20px, env(safe-area-inset-left, 0px))",
        paddingRight: "max(20px, env(safe-area-inset-right, 0px))",
      }}
    >
      {children}
    </div>
  );
}

export function PageHead({ title, sub }: { title: string; sub?: string | null }) {
  return (
    <header className="flex flex-col gap-1.5">
      <h1 className="m-0 font-[family-name:var(--font-display)] text-[26px] leading-tight font-bold text-balance">
        {title}
      </h1>
      {sub ? <p className="m-0 max-w-[80ch] text-[var(--muted)]">{sub}</p> : null}
    </header>
  );
}

export function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="min-w-[120px] rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2.5">
      <b className="tabular block font-[family-name:var(--font-display)] text-[22px] font-bold">
        {value}
      </b>
      <span className="text-xs text-[var(--muted)]">{label}</span>
    </div>
  );
}

export function Stats({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap gap-2.5">{children}</div>;
}

export function TableBox({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-[10px] border border-[var(--line)] bg-[var(--surface)]">
      {children}
    </div>
  );
}

export function Pill({ children, tone = "accent" }: { children: ReactNode; tone?: "accent" | "soft" | "zero" }) {
  const tones = {
    accent: "bg-[var(--accent)] text-[var(--surface)]",
    soft: "bg-[var(--accent-soft)] text-[var(--accent)] shadow-[inset_0_0_0_1px_var(--accent)]",
    zero: "text-[var(--muted)] shadow-[inset_0_0_0_1px_var(--line)]",
  } as const;
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${tones[tone]}`}>
      {children}
    </span>
  );
}

export function Note({ children }: { children: ReactNode }) {
  return (
    <p className="m-0 max-w-[86ch] text-[12.5px] text-[var(--muted)]">{children}</p>
  );
}

/** Banded pill used for size, hours and shift rating: three steps from neutral
 *  to green, so a scannable column reads at a glance. */
export function Tone({ tone, children }: { tone: "sz1" | "sz2" | "sz3"; children: ReactNode }) {
  const tones = {
    sz1: "bg-[var(--sz1)]",
    sz2: "bg-[var(--sz2)]",
    sz3: "bg-[var(--sz3)]",
  } as const;
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold text-[var(--ink)] ${tones[tone]}`}
    >
      {children}
    </span>
  );
}
