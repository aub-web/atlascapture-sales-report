"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type SubItem = { href: string; label: string; meta?: string };
export type Group = { href: string; label: string; sub: string; items: SubItem[] };

function Sub({ item, current }: { item: SubItem; current: boolean }) {
  return (
    // shrink-0 so the items keep their width in the horizontal strip the list
    // becomes on a phone.
    <li className="max-md:shrink-0">
      <Link
        href={item.href}
        aria-current={current ? "page" : undefined}
        className={[
          "flex flex-col gap-px rounded-md px-2.5 py-1.5 text-[13px] leading-tight no-underline",
          "max-md:whitespace-nowrap",
          "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rail-mark)]",
          current
            ? "bg-[var(--rail-sel)] font-semibold text-[var(--rail-ink)] shadow-[inset_2px_0_0_var(--rail-mark)]"
            : "font-medium text-[var(--rail-muted)] hover:bg-[var(--rail-sel)] hover:text-[var(--rail-ink)]",
        ].join(" ")}
      >
        {item.label}
        {item.meta ? (
          <span
            className={`tabular text-[11px] ${
              current ? "text-[var(--rail-mark)]" : "text-[var(--rail-muted)] opacity-85"
            }`}
          >
            {item.meta}
          </span>
        ) : null}
      </Link>
    </li>
  );
}

export default function Sidebar({ groups }: { groups: Group[] }) {
  const pathname = usePathname();

  return (
    // h-screen, not max-h-screen: the parent row is items-start, so without an
    // explicit height the rail is only as tall as its contents and the colour
    // stops partway down the window.
    <aside
      className="flex w-full shrink-0 flex-col gap-5 bg-[var(--rail)] py-5 text-[var(--rail-ink)] md:sticky md:top-0 md:h-screen md:w-[258px] md:overflow-y-auto"
      style={{
        paddingLeft: "max(16px, env(safe-area-inset-left, 0px))",
        paddingRight: "max(16px, env(safe-area-inset-right, 0px))",
      }}
    >
      <div className="flex flex-col gap-0.5">
        <b className="font-[family-name:var(--font-display)] text-base leading-tight font-bold">
          Field Ops Sales Report
        </b>
        <span className="text-[11.5px] font-medium tracking-[0.06em] text-[var(--rail-muted)] uppercase">
          Atlas Capture · Philippines
        </span>
      </div>

      <nav className="flex flex-col gap-1.5" aria-label="Reports">
        {groups.map((g) => {
          const open = pathname.startsWith(g.href);
          return (
            <div key={g.href} className="flex flex-col gap-0.5">
              <Link
                href={g.items[0]?.href ?? g.href}
                aria-expanded={open}
                className={[
                  "flex flex-col gap-0.5 rounded-md px-2.5 py-2 no-underline",
                  "font-[family-name:var(--font-display)] text-sm leading-tight font-semibold text-[var(--rail-ink)]",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rail-mark)]",
                  open ? "bg-[var(--rail-deep)]" : "hover:bg-[var(--rail-sel)]",
                ].join(" ")}
              >
                {g.label}
                <span
                  className={`font-[family-name:var(--font-sans)] text-[11.5px] leading-snug font-normal ${
                    open ? "text-[var(--rail-mark)]" : "text-[var(--rail-muted)]"
                  }`}
                >
                  {g.sub}
                </span>
              </Link>

              {/* The sub-tabs are a column under the report on desktop; on a
                  phone they become one scrolling row, because wrapping these
                  two-line items into a grid makes the order hard to follow. */}
              {open ? (
                <ul className="m-0 ml-2.5 flex list-none flex-col gap-px border-l border-[var(--rail-line)] py-1 pl-2.5 max-md:ml-0 max-md:flex-row max-md:flex-nowrap max-md:gap-1.5 max-md:overflow-x-auto max-md:border-l-0 max-md:pb-1.5 max-md:pl-0">
                  {g.items.map((item) => (
                    <Sub key={item.href} item={item} current={pathname === item.href} />
                  ))}
                </ul>
              ) : null}
            </div>
          );
        })}
      </nav>

      <div className="mt-auto flex flex-col gap-1.5 text-[11.5px] leading-relaxed text-[var(--rail-muted)]">
        <div>Built from two source reports.</div>
        <div>
          <a
            className="font-semibold text-[var(--rail-mark)] hover:underline"
            href="https://claude.ai/artifact/ERgocXWCPfi4FCPrRp76iV"
          >
            Utilization dashboard
          </a>
        </div>
      </div>
    </aside>
  );
}
