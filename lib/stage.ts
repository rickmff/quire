const SANDBOX = "allow-scripts allow-forms allow-pointer-lock allow-popups allow-popups-to-escape-sandbox";
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1"]);

export function stageOrigin(value: string | undefined) {
  if (!value) return "";
  try {
    const url = new URL(value);
    if (url.protocol === "https:" || (url.protocol === "http:" && LOCAL_HOSTS.has(url.hostname))) return url.origin;
  } catch {}
  return "";
}

export const STAGE_ORIGIN = stageOrigin(process.env.NEXT_PUBLIC_STAGE_ORIGIN);
export const STAGE_HOST = STAGE_ORIGIN && new URL(STAGE_ORIGIN).hostname;
export const STAGE_IS_LOCAL = LOCAL_HOSTS.has(STAGE_HOST);

export const stageSandbox = (ownOrigin: boolean) => (ownOrigin ? `${SANDBOX} allow-same-origin` : SANDBOX);

export function stageFrame(stage: string, app: string) {
  const own = stage !== "" && stage !== app;
  return {
    src: (path: string) => (own ? stage + path : path),
    sandbox: stageSandbox(own),
    trusts: (origin: string) => (own ? origin === stage : origin === "null" || origin === app),
    target: own ? stage : "*",
  };
}
