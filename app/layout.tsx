import type { Metadata } from "next";
import { Archivo, IBM_Plex_Sans } from "next/font/google";
import { Suspense } from "react";
import "./globals.css";
import Sidebar, { type Group } from "@/components/Sidebar";
import { LEAD_LIST_META, getLeadCounts, getUtilizationTabs } from "@/lib/data";

const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});
const plex = IBM_Plex_Sans({
  variable: "--font-plex",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "Field Ops Sales Report",
  description:
    "Weekly utilization and the PH P0/P1 lead lists, with each source report's tabs as sub-tabs.",
};

/** The rail is built from the database, so adding a tab or a list is a row
 *  rather than an edit here. */
async function Nav() {
  const [tabs, counts] = await Promise.all([getUtilizationTabs(), getLeadCounts()]);

  const groups: Group[] = [
    {
      href: "/utilization",
      label: "Weekly Utilization",
      sub: "Direct by SDR, External by partner",
      items: tabs.map((t) => ({
        href: `/utilization/${t.slug}`,
        label: t.title,
        meta: t.subtitle ?? undefined,
      })),
    },
    {
      href: "/leads",
      label: "PH Leads by Prio Rating",
      sub: "P0 and P1, pulled 2–3 Dec 2026",
      items: [
        ...counts.map(({ list, count }) => ({
          href: `/leads/${LEAD_LIST_META[list].slug}`,
          label: LEAD_LIST_META[list].title,
          meta: `${LEAD_LIST_META[list].subtitle} · ${count}`,
        })),
        { href: "/leads/pending", label: "Pending for Onboarding", meta: "from the sheet" },
        { href: "/leads/status", label: "Business Type Status", meta: "26 Nov 2026 status page" },
        { href: "/leads/summary", label: "Summary", meta: "calculator by business type" },
      ],
    },
  ];

  return <Sidebar groups={groups} />;
}

function NavFallback() {
  return (
    <div
      className="w-full shrink-0 bg-[var(--rail)] py-5 md:sticky md:top-0 md:h-screen md:w-[258px]"
      style={{
        paddingLeft: "max(16px, env(safe-area-inset-left, 0px))",
        paddingRight: "16px",
      }}
    >
      <b className="font-[family-name:var(--font-display)] text-base font-bold text-[var(--rail-ink)]">
        Field Ops Sales Report
      </b>
    </div>
  );
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${archivo.variable} ${plex.variable} h-full antialiased`}>
      <body className="min-h-full">
        <div className="flex min-h-screen flex-col items-stretch md:flex-row md:items-start">
          <Suspense fallback={<NavFallback />}>
            <Nav />
          </Suspense>
          <main className="min-w-0 flex-1">{children}</main>
        </div>
      </body>
    </html>
  );
}
