"use client";

import { SITE_URL } from "@/lib/seo";
import { useClientValue } from "@/lib/useClientValue";
import { CopyButton } from "./CopyButton";

const SKILL_COMMAND = "npx skills add rickmff/quire --skill quire";

export function Agents({ copy }: { copy: (text: string, msg: string) => Promise<boolean> }) {
  const origin = useClientValue(() => window.location.origin, SITE_URL);
  const url = `${origin}/api/mcp`;
  const rows = [
    { name: "Claude Code", text: `claude mcp add --transport http quire "${url}"` },
    { name: "Codex", text: `codex mcp add quire --url "${url}"` },
    { name: "Cursor, Windsurf, VS Code", text: JSON.stringify({ mcpServers: { quire: { url } } }, null, 2) },
  ];
  return (
    <section className="max-w-2xl pb-24">
      <div className="flex h-12 items-center">
        <h1 className="font-medium">Agents</h1>
      </div>
      <p className="text-muted">
        Add Quire as an MCP server. Your agent can then search components by type and motion, and read their real source
        code before it writes UI.
      </p>

      <div className="mt-6 flex flex-col gap-4">
        {rows.map((r) => (
          <div key={r.name}>
            <div className="flex items-center justify-between">
              <span className="text-[12px] text-faint">{r.name}</span>
              <CopyButton onCopy={() => copy(r.text, "Copied")} />
            </div>
            <pre className="mt-1 overflow-x-auto rounded-md bg-field px-3 py-2 font-mono text-[11px] text-muted">
              {r.text}
            </pre>
          </div>
        ))}
      </div>

      <h2 className="mt-10 font-medium">Skill</h2>
      <p className="mt-2 text-[12px] text-muted">
        The Quire skill teaches your agent the workflow: recommend, read the real source, then build. It pairs with the
        UI SDK skill for focus, keyboard and ARIA.
      </p>
      <div className="mt-3">
        <div className="flex items-center justify-between">
          <span className="text-[12px] text-faint">Any agent</span>
          <CopyButton onCopy={() => copy(SKILL_COMMAND, "Copied")} />
        </div>
        <pre className="mt-1 overflow-x-auto rounded-md bg-field px-3 py-2 font-mono text-[11px] text-muted">
          {SKILL_COMMAND}
        </pre>
      </div>

      <h2 className="mt-10 font-medium">In the browser</h2>
      <p className="mt-2 text-[12px] text-muted">
        Quire&apos;s controls are built on{" "}
        <a
          href="https://ui-sdk.dev"
          target="_blank"
          rel="noreferrer"
          className="text-fg underline underline-offset-2 hover:no-underline"
        >
          UI SDK
        </a>
        . In a browser with WebMCP, its agent gets <code className="text-fg">snapshot</code>,{" "}
        <code className="text-fg">query</code> and <code className="text-fg">act</code>, so it can open the command menu
        and run any command without clicking. Commands that delete or replace your library stay with you.
      </p>

      <h2 className="mt-10 font-medium">MCP tools</h2>
      <ul className="mt-2 flex flex-col gap-1.5 text-[12px] text-muted">
        <li>
          <code className="text-fg">quire_recommend(brief)</code> picks component types from a plain brief and returns
          references for each.
        </li>
        <li>
          <code className="text-fg">quire_search_components</code> by words, type, motion trigger, tech, engine or site,
          a page at a time.
        </li>
        <li>
          <code className="text-fg">quire_get_component_source(id)</code> returns the real code from the site&apos;s
          registry or repo.
        </li>
        <li>
          <code className="text-fg">quire_get_collection(link)</code> returns a collection you made here, from the link
          that Copy collection for agent puts in the brief.
        </li>
        <li>
          <code className="text-fg">quire_get_components(ids)</code> returns up to 20 picked components at once, such as
          a collection.
        </li>
        <li>
          <code className="text-fg">quire_get_component</code>, <code className="text-fg">quire_get_filters</code>
          {", "}
          <code className="text-fg">quire_list_libraries</code>.
        </li>
      </ul>
    </section>
  );
}
