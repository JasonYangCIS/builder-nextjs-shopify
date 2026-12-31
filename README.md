# builder-nextjs-shopify

A reference implementation of a headless storefront built with **Next.js 16** (App Router), **Shopify** and **Builder.io**. Read it to see how the three fit together, using Builder's Gen 2 React SDK (`@builder.io/sdk-react`). It is a sandbox, not a starter kit: it isn't packaged to be cloned and run, and its UI primitives come from a separate package (`@jasonyangcis/core-ui`).

The demo store is themed as **Xenosphere**, a fictional sci-fi shop.

## How it fits together

```
┌──────────────────────────────┐
│ Builder.io                   │  Editors pick what to show.
│ pages, blocks, blog posts    │  Stores Shopify HANDLES only,
└──────────────────────────────┘  never product data.
               │
               │ ① content + handles
               │    e.g. { shopifyProductHandle: "my-product" }
               ▼
┌──────────────────────────────┐   ② query by handle    ┌──────────────────────────┐
│ Next.js server               │ ─────────────────────▶ │ Shopify                  │
│ pages + route handlers       │                        │ Storefront API           │
│                              │ ◀───────────────────── │ Customer Account API     │
└──────────────────────────────┘   ③ title, price,      └──────────────────────────┘
               │      ▲               images, inventory               │
               │      │                                               │
               │      └──────────── webhooks: refresh cache ──────────┘
               │ ④ rendered page
               ▼
┌──────────────────────────────┐
│ Browser                      │
└──────────────────────────────┘
```

Builder's SDK also runs in the browser, for visual editing and tracking.

**The browser never calls Shopify's APIs.** Cart and account requests go to this app, which calls Shopify from the server, so tokens stay there. For login, logout and checkout, the browser is redirected to pages Shopify hosts.

## Where the handles are stored

| What | Where the handle is stored | How it is used |
|---|---|---|
| `ProductGridSelected` block | `handles[].shopifyProductHandle` | Server-fetches those products in the editor's order |
| `ProductGrid` block | `collectionHandle` (optional) | Server-fetches that collection, or a product listing if empty |
| `ProductCard` and `CompareCards` blocks | `productHandle` | Fetched from the browser through `/api/products` |
| `/products/[handle]` route | `data.handle` on a `product` entry | The URL handle loads the Shopify product and, separately, the matching Builder entry |
| `/collections/[handle]` route | `collection` entry targeting, plus `data.handle` | Targeting picks the entry; `data.handle` lists the pages to pre-build |

## Where to look

| To see how to… | Start at |
|---|---|
| Render Builder pages from a catch-all route | [`app/[...page]/page.tsx`](./app/%5B...page%5D/page.tsx) |
| Combine Shopify product data with Builder content | [`app/products/[handle]/page.tsx`](./app/products/%5Bhandle%5D/page.tsx) |
| Fetch Builder content | [`lib/builder/client.ts`](./lib/builder/client.ts) |
| Render Builder content | [`components/builder/RenderBuilderContent`](./components/builder/RenderBuilderContent/RenderBuilderContent.tsx) |
| Register your own components in Builder | [`builder-registry.ts`](./builder-registry.ts) and any `*.builder.ts` file, such as [`ProductGrid.builder.ts`](./components/shopify/ProductGrid/ProductGrid.builder.ts) |
| Server-render data inside Builder blocks | [`lib/builder/prefetch.ts`](./lib/builder/prefetch.ts) and [`prefetchBuilderFallback.ts`](./components/builder/prefetchBuilderFallback.ts) |
| Support live preview in the Builder editor | [`app/preview/page.tsx`](./app/preview/page.tsx) and [`proxy.ts`](./proxy.ts) |
| Query the Storefront API | [`lib/shopify/storefront-client.ts`](./lib/shopify/storefront-client.ts), [`product.ts`](./lib/shopify/product.ts), [`queries/`](./lib/shopify/queries) |
| Build a cart | [`app/api/cart/route.ts`](./app/api/cart/route.ts), [`lib/shopify/cart.ts`](./lib/shopify/cart.ts), [`lib/cart/useCart.ts`](./lib/cart/useCart.ts) |
| Sign customers in (OAuth with PKCE) | [`app/api/auth/`](./app/api/auth) and [`lib/auth/`](./lib/auth) |
| Show a customer's order history | [`app/api/customer/route.ts`](./app/api/customer/route.ts) and [`queries/customer.ts`](./lib/shopify/queries/customer.ts) |
| Refresh cached pages when Shopify changes | [`app/api/webhooks/shopify/route.ts`](./app/api/webhooks/shopify/route.ts) |
| Build a blog on Builder content | [`app/blog/`](./app/blog) and [`lib/blog/`](./lib/blog) |
| Add SEO metadata, structured data and a sitemap | [`app/products/[handle]/page.tsx`](./app/products/%5Bhandle%5D/page.tsx), [`app/sitemap.ts`](./app/sitemap.ts), [`lib/blog/json-ld.ts`](./lib/blog/json-ld.ts) |
| Validate environment variables | [`lib/env.ts`](./lib/env.ts) |

## Builder models

| Model | Kind | Used by |
|---|---|---|
| `page` | Page | `app/page.tsx` (home) and `app/[...page]/page.tsx` |
| `product` | Page | Optional section below the product details |
| `collection` | Page | `app/collections/[handle]/page.tsx` |
| `blog-post` | Page | `app/blog/` |
| `blog-author`, `blog-category` | Data | Referenced by blog posts |
| `editorial-profile` | Data | Rules for the AI blog-publishing workflow |

`config.ts` also reserves `announcement-bar`, which no route fetches yet.

## Before using this in production

- The login callback checks the ID token's nonce but does not verify its signature against Shopify's keys.
- There is no customer token refresh.

## What you can skip

These aren't part of the integration:

- **Demo features:** Sigil Forge (`components/marketing/SigilForge`), the design system page (`/design-system`), the wishlist and CompareCards.
- **AI tooling:** [`AGENTS.md`](./AGENTS.md) and `.builder/` are instructions for Builder.io Fusion, the AI environment this repo is developed in.
- **Internal notes and plumbing:** `docs/plans/`, `docs/next-steps.md` and `scripts/`.

## Further reading

- [`docs/runbook.md`](./docs/runbook.md): environment variables, Customer Account API setup and webhooks
- [`docs/blog-publishing.md`](./docs/blog-publishing.md): the governed AI blog-publishing workflow
- [`docs/supply-chain-security.md`](./docs/supply-chain-security.md): malware scanning for npm installs
