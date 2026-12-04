import { isAbsolute, relative, resolve } from "node:path";

const PACKAGE = /^(?:@[a-z0-9][a-z0-9._~-]*\/)?[a-z0-9][a-z0-9._~-]*$/;

export function inside(base: string, path: string): string | null {
  if (typeof path !== "string" || !path || path.includes("\0")) return null;
  const root = resolve(base);
  const full = resolve(root, path);
  const rel = relative(root, full);
  return rel && !rel.startsWith("..") && !isAbsolute(rel) ? full : null;
}

export function npmPackage(name: unknown): string | null {
  return typeof name === "string" && name.length <= 214 && PACKAGE.test(name) ? name : null;
}
