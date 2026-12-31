import { createHmac } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { shopifyFetch, revalidateTag } = vi.hoisted(() => ({
  shopifyFetch: vi.fn(),
  revalidateTag: vi.fn(),
}));

vi.mock("./storefront-client", () => ({ shopifyFetch }));
vi.mock("next/cache", () => ({ revalidateTag }));
vi.mock("@/lib/env", () => ({ env: { SHOPIFY_WEBHOOK_SECRET: "test-secret" } }));

import { getCollection, getProductByHandle } from "./product";
import { POST } from "@/app/api/webhooks/shopify/route";

async function revalidatedBy(topic: string, payload: object): Promise<string[]> {
  const body = JSON.stringify(payload);
  const hmac = createHmac("sha256", "test-secret").update(body).digest("base64");
  await POST(
    new Request("http://test/api/webhooks/shopify", {
      method: "POST",
      headers: { "x-shopify-topic": topic, "x-shopify-hmac-sha256": hmac },
      body,
    }),
  );
  return revalidateTag.mock.calls.map(([tag]) => tag as string);
}

async function tagsFor(read: () => Promise<unknown>): Promise<string[]> {
  await read();
  return shopifyFetch.mock.lastCall![0].tags;
}

describe("webhooks flush the cached Shopify reads", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    shopifyFetch.mockResolvedValue({ data: { product: null, collection: null } });
  });

  it.each([
    ["products/update", { handle: "deck" }],
    ["products/delete", { id: 1 }],
    ["inventory_levels/update", { inventory_item_id: 1 }],
  ])("%s refreshes product and collection reads", async (topic, payload) => {
    const revalidated = await revalidatedBy(topic, payload);
    const product = await tagsFor(() => getProductByHandle("deck"));
    const collection = await tagsFor(() => getCollection("all"));
    expect(product.some((tag) => revalidated.includes(tag))).toBe(true);
    expect(collection.some((tag) => revalidated.includes(tag))).toBe(true);
  });

  it("collections/update refreshes collection reads", async () => {
    const revalidated = await revalidatedBy("collections/update", { handle: "all" });
    const collection = await tagsFor(() => getCollection("all"));
    expect(collection.some((tag) => revalidated.includes(tag))).toBe(true);
  });
});
