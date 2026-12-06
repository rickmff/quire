export const MAX_LINK_ITEMS = 40;
export const MAX_CODE = 6000;

export type LinkItem = { id: string; note?: string } | { url: string; title: string; install?: string; note?: string };

export type CollectionLink = { name: string; items: LinkItem[] };

const toBase64Url = (s: string) => {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

export const fromBase64Url = (s: string) => {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  return new TextDecoder().decode(Uint8Array.from(bin, (ch) => ch.charCodeAt(0)));
};

const cut = (s: string | undefined, max: number) => (s && s.trim() ? s.trim().slice(0, max) : undefined);

export function encodeCollection({ name, items }: CollectionLink) {
  const c = items.slice(0, MAX_LINK_ITEMS).map((x) => {
    const o = cut(x.note, 500);
    if ("id" in x) return { i: x.id, ...(o ? { o } : {}) };
    const s = cut(x.install, 300);
    return { u: x.url, t: x.title.slice(0, 160), ...(s ? { s } : {}), ...(o ? { o } : {}) };
  });
  return toBase64Url(JSON.stringify({ v: 1, n: name.trim().slice(0, 80) || "Collection", c }));
}

export const collectionUrl = (base: string, link: CollectionLink) => `${base}/c/${encodeCollection(link)}`;

export function codeFrom(input: string) {
  const s = input.trim();
  const m = /\/c\/([A-Za-z0-9_-]+)/.exec(s);
  return m ? m[1] : s;
}
