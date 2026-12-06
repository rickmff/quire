import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { catalog, libraryName } from "@/lib/catalog";
import { decodeCollection } from "@/lib/collectionLinkRead";
import { SITE_URL } from "@/lib/seo";

type Props = { params: Promise<{ code: string }> };

export const metadata: Metadata = {
  title: "Collection",
  description: "A collection of UI components made in Quire, ready for an AI agent.",
  robots: { index: false, follow: false },
};

export default async function CollectionPage({ params }: Props) {
  const { code } = await params;
  const col = decodeCollection(code);
  if (!col) notFound();
  const link = `${SITE_URL}/c/${code}`;
  const rows = col.items.map((x) => {
    if (!("id" in x)) return { key: x.url, title: x.title, site: new URL(x.url).hostname, href: x.url, note: x.note };
    const c = catalog.components.find((c) => c.id === x.id);
    return {
      key: x.id,
      title: c?.title ?? x.id,
      site: c ? libraryName(c) : "Not in the catalog",
      href: c?.docs,
      note: x.note,
    };
  });
  return (
    <main id="main" className="mx-auto max-w-2xl px-4 py-16">
      <p className="text-[12px] text-faint">
        <Link href="/" className="hover:text-fg">
          quire
        </Link>{" "}
        collection
      </p>
      <h1 className="mt-2 font-medium">
        {col.name} <span className="text-faint tabular-nums">{rows.length}</span>
      </h1>
      <p className="mt-4 text-muted">
        Give this link to an agent that has the Quire MCP. It calls{" "}
        <code className="text-fg">quire_get_collection</code> and builds the page with these components.
      </p>
      <pre className="mt-3 overflow-x-auto rounded-md bg-field px-3 py-2 font-mono text-[11px] text-muted">{link}</pre>
      <p className="mt-2 text-[12px] text-faint">
        No MCP yet?{" "}
        <Link href="/app/agents" className="text-fg underline underline-offset-2 hover:no-underline">
          Connect your agent
        </Link>
        .
      </p>
      <ol className="mt-8 flex flex-col gap-3">
        {rows.map((r, n) => (
          <li key={r.key} className="flex gap-3">
            <span className="w-5 shrink-0 text-right text-faint tabular-nums">{n + 1}</span>
            <div className="min-w-0">
              {r.href ? (
                <a href={r.href} target="_blank" rel="noreferrer" className="hover:underline">
                  {r.title}
                </a>
              ) : (
                <span>{r.title}</span>
              )}
              <span className="ml-2 text-[12px] text-faint">{r.site}</span>
              {r.note && <p className="text-[12px] text-muted">{r.note}</p>}
            </div>
          </li>
        ))}
      </ol>
    </main>
  );
}
