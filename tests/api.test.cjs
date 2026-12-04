const { test, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const ts = require("typescript");
const fs = require("node:fs");
const vm = require("node:vm");
const { URLSearchParams } = require("node:url");
const compiled = ts.transpileModule(fs.readFileSync("src/lib/api.ts", "utf8"), {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2020,
  },
}).outputText;
const sandbox = {
  exports: {},
  process: { env: {} },
  Headers,
  FormData,
  URL,
  URLSearchParams,
  Intl,
  fetch: (...args) => global.fetch(...args),
};
vm.runInNewContext(compiled, sandbox);
const { api, send, ApiError, imageUrl } = sandbox.exports;
const originalFetch = global.fetch;
afterEach(() => {
  global.fetch = originalFetch;
});
function response(body, status = 200, headers = {}) {
  global.fetch = async () =>
    new Response(body === null ? null : JSON.stringify(body), {
      status,
      headers,
    });
}
test("both success envelopes retain data and pagination", async () => {
  for (const success of [undefined, true]) {
    response({
      ...(success === undefined ? {} : { success }),
      data: [{ id: "one" }],
      meta: { total: 1, page: 1 },
    });
    const result = await api("/menus");
    assert.equal(result.data[0].id, "one");
    assert.equal(result.meta.total, 1);
  }
});
test("204 succeeds without attempting JSON parsing", async () => {
  response(null, 204);
  assert.equal((await api("/admin/faqs/1", { method: "DELETE" })).data, null);
});
test("field errors, codes and Retry-After are retained", async () => {
  response(
    {
      error: {
        code: "VALIDATION_ERROR",
        message: "Invalid",
        fields: { price: ["Too low"] },
      },
    },
    429,
    { "Retry-After": "60" },
  );
  await assert.rejects(
    api("/menus"),
    (e) =>
      e instanceof ApiError &&
      e.fields.price[0] === "Too low" &&
      e.retryAfter === "60" &&
      e.code === "VALIDATION_ERROR",
  );
});
test("top-level error envelope is rejected", async () => {
  response({ success: false, message: "Unauthorized" }, 401);
  await assert.rejects(api("/auth/me"), /Unauthorized/);
});
test("success false is not accepted even on HTTP 200", async () => {
  response({ success: false, message: "Rejected" });
  await assert.rejects(api("/menus"), /Rejected/);
});
test("202 PAYMENT_INITIALIZING error envelope is pending, not failure", async () => {
  response(
    {
      error: {
        code: "PAYMENT_INITIALIZING",
        message: "Wait",
        payment_id: "p1",
      },
    },
    202,
  );
  const result = await send("/orders/1/payment", {});
  assert.equal(result.pending, true);
  assert.equal(result.status, 202);
});
test("non-initialization error on HTTP 202 is still surfaced", async () => {
  response({ error: { code: "UNEXPECTED", message: "Error" } }, 202);
  await assert.rejects(api("/orders/1"), /Error/);
});
test("all browser requests include credentials without authorization tokens", async () => {
  global.fetch = async (url, options) => {
    assert.equal(options.credentials, "include");
    assert.equal(options.cache, "no-store");
    assert.equal(options.headers.has("Authorization"), false);
    assert.equal(url, "/api/backend/auth/me");
    return new Response('{"data":{}}');
  };
  await api("/auth/me");
});
test("FormData leaves multipart boundary to browser", async () => {
  const form = new FormData();
  form.set("purpose", "menu");
  global.fetch = async (url, options) => {
    assert.equal(options.body, form);
    assert.equal(options.headers.has("Content-Type"), false);
    return new Response('{"data":{"id":"upload1"}}');
  };
  await api("/admin/uploads", { method: "POST", body: form });
});
test("relative upload URL resolves against backend origin and unsafe schemes are rejected", () => {
  assert.equal(
    imageUrl("/uploads/menu/one.webp"),
    "https://makanan.fronli.my.id/uploads/menu/one.webp",
  );
  assert.equal(imageUrl("javascript:alert(1)"), "");
  assert.equal(imageUrl(null), "");
});
test("network failure has an actionable message", async () => {
  global.fetch = async () => {
    throw new TypeError("Failed to fetch");
  };
  await assert.rejects(
    api("/menus"),
    (e) => e.status === 0 && e.message.includes("koneksi"),
  );
});
test("malformed successful response is not treated as successful data", async () => {
  global.fetch = async () => new Response("<html>bad gateway</html>");
  await assert.rejects(api("/menus"), /tidak dapat dibaca/);
});
test("Retry-After handles seconds and HTTP dates", () => {
  const { retryAfterMs } = sandbox.exports;
  assert.equal(retryAfterMs("60", 0), 60000);
  assert.equal(
    retryAfterMs(
      "Wed, 02 Dec 2026 15:00:10 GMT",
      Date.parse("Wed, 02 Dec 2026 15:00:00 GMT"),
    ),
    10000,
  );
  assert.equal(retryAfterMs("invalid", 0), 0);
});

test("admin order aggregation fetches later pages with the same filters", async () => {
  const requested = [];
  global.fetch = async (path) => {
    const url = new URL(path, "http://localhost:3000");
    assert.equal(url.pathname, "/api/backend/admin/orders");
    assert.equal(url.searchParams.get("q"), "ORD-001");
    assert.equal(url.searchParams.get("payment_status"), "paid");
    assert.equal(url.searchParams.get("per_page"), "100");
    const page = Number(url.searchParams.get("page"));
    requested.push(page);
    return new Response(
      JSON.stringify({
        data: [{ id: `order-${page}` }],
        meta: { page, total_pages: 3 },
      }),
    );
  };

  const { data } = await sandbox.exports.apiAllPages(
    "/admin/orders?page=1&per_page=100&q=ORD-001&payment_status=paid",
    {},
  );
  assert.deepEqual(requested, [1, 2, 3]);
  assert.deepEqual(Array.from(data, (order) => order.id), [
    "order-1",
    "order-2",
    "order-3",
  ]);
});

test("rating deletion forwards the required reason and accepts 204", async () => {
  global.fetch = async (url, options) => {
    assert.equal(url, "/api/backend/admin/ratings/rating-1");
    assert.equal(options.method, "DELETE");
    assert.equal(options.headers.get("Content-Type"), "application/json");
    assert.deepEqual(JSON.parse(options.body), { reason: "Ulasan duplikat" });
    return new Response(null, { status: 204 });
  };

  const result = await send(
    "/admin/ratings/rating-1",
    { reason: "Ulasan duplikat" },
    "DELETE",
  );
  assert.equal(result.status, 204);
  assert.equal(result.data, null);
});
