import { readFileSync } from "node:fs";
import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import type { ManyResult, SearchResult } from "../lib/mcpShapes";

const xml = readFileSync("docs/mcp-evals.xml", "utf8");

async function expectedAnswer(page: Page, question: string) {
  const answers = await page.evaluate(
    ({ xml, question }) => {
      const doc = new DOMParser().parseFromString(xml, "application/xml");
      return Array.from(doc.querySelectorAll("qa_pair"))
        .filter((pair) => pair.querySelector("question")?.textContent.trim() === question)
        .map((pair) => pair.querySelector("answer")?.textContent.trim());
    },
    { xml, question },
  );
  expect(answers, question).toHaveLength(1);
  expect(answers[0]).toBeTruthy();
  return answers[0];
}

async function call<T>(request: APIRequestContext, name: string, args: object): Promise<T> {
  const response = await request.post("/api/mcp", {
    data: { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } },
  });
  await expect(response).toBeOK();
  const { error, result } = await response.json();
  expect(error).toBeUndefined();
  expect(result.isError).not.toBe(true);
  return result.structuredContent;
}

test("What is the Quire id of the one-time-password input in Prestige UI?", async ({ page, request }, info) => {
  const answer = await expectedAnswer(page, info.title);
  const result = await call<SearchResult>(request, "quire_search_components", { library: "prestige", query: "otp" });
  expect(result.total).toBe(1);
  expect(result.items.map((item) => item.id)).toEqual([answer]);
});

test("A user picked magicui/dock and uibrik/balloon-button for a page. Which of the two has a Three.js dependency? Answer with its Quire id.", async ({
  page,
  request,
}, info) => {
  const answer = await expectedAnswer(page, info.title);
  const ids = ["magicui/dock", "uibrik/balloon-button"];
  const result = await call<ManyResult>(request, "quire_get_components", { ids });
  expect(result.missing).toEqual([]);
  expect(result.items.map((item) => item.id).sort()).toEqual(ids);
  const matches = result.items.filter((item) => item.dependencies?.includes("three"));
  expect(matches.map((item) => item.id)).toEqual([answer]);
});
