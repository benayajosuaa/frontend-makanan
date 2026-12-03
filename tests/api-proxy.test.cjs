const { test, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const ts = require("typescript");
const fs = require("node:fs");
const vm = require("node:vm");
const env = { NODE_ENV: "development" };
const context = {
  exports: {},
  process: { env },
  URL,
  Headers,
  Response,
  fetch: (...args) => global.fetch(...args),
};
vm.runInNewContext(
  ts.transpileModule(fs.readFileSync("src/lib/api-proxy.ts", "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  }).outputText,
  context,
);
const { proxyApi } = context.exports;
const original = global.fetch;
afterEach(() => {
  global.fetch = original;
  env.NODE_ENV = "development";
});
function request(path, options = {}) {
  return new Request("http://localhost:3000/api/backend/" + path, options);
}
test("login sets first-party HttpOnly cookie; next me request forwards the same session", async () => {
  let step = 0;
  global.fetch = async (url, options) => {
    if (step++ === 0) {
      assert.equal(
        String(url),
        "https://makanan.fronli.my.id/api/v1/auth/login",
      );
      assert.equal(options.headers.get("origin"), "http://localhost:3000");
      assert.equal(
        Buffer.from(options.body).toString(),
        '{"email":"test@example.com"}',
      );
      return new Response('{"data":{"role":"client"}}', {
        headers: {
          "Set-Cookie":
            "session_token=test-session; Domain=makanan.fronli.my.id; Path=/api/v1; HttpOnly; Secure; SameSite=Lax",
        },
      });
    }
    assert.equal(options.headers.get("cookie"), "session_token=test-session");
    return new Response('{"data":{"role":"client"}}');
  };
  const login = await proxyApi(
    request("auth/login", {
      method: "POST",
      headers: {
        origin: "http://localhost:3000",
        "content-type": "application/json",
      },
      body: '{"email":"test@example.com"}',
    }),
    ["auth", "login"],
  );
  const cookie = login.headers.getSetCookie()[0];
  assert.match(cookie, /HttpOnly/i);
  assert.match(cookie, /SameSite=Lax/);
  assert.match(cookie, /Path=\/(?:;|$)/);
  assert.doesNotMatch(cookie, /Domain=|; Secure/i);
  const me = await proxyApi(
    request("auth/me", {
      headers: { cookie: cookie.split(";")[0] + "; unrelated=private" },
    }),
    ["auth", "me"],
  );
  assert.equal((await me.json()).data.role, "client");
});
test("production preserves Secure, HttpOnly and SameSite while removing backend Domain", async () => {
  env.NODE_ENV = "production";
  global.fetch = async () =>
    new Response("{}", {
      headers: {
        "Set-Cookie":
          "session_token=value; Domain=backend.example; Secure; HttpOnly; SameSite=Strict",
      },
    });
  const r = await proxyApi(
    new Request("https://frontend.example/api/backend/auth/me"),
    ["auth", "me"],
  );
  assert.match(r.headers.get("set-cookie"), /Secure/);
  assert.match(r.headers.get("set-cookie"), /SameSite=Strict/);
  assert.doesNotMatch(r.headers.get("set-cookie"), /Domain=/);
});
test("logout forwards expired cookie and preserves 204", async () => {
  global.fetch = async () =>
    new Response(null, {
      status: 204,
      headers: {
        "Set-Cookie":
          "session_token=; Max-Age=0; Path=/api/v1; HttpOnly; SameSite=Lax",
      },
    });
  const r = await proxyApi(
    request("auth/logout", {
      method: "POST",
      headers: { origin: "http://localhost:3000" },
    }),
    ["auth", "logout"],
  );
  assert.equal(r.status, 204);
  assert.match(r.headers.get("set-cookie"), /Max-Age=0/);
  assert.equal(await r.text(), "");
});
test("cross-origin mutations are rejected before contacting backend", async () => {
  global.fetch = async () => {
    throw Error("must not call");
  };
  for (const origin of [undefined, "https://evil.example"]) {
    const r = await proxyApi(
      request("orders", { method: "POST", headers: origin ? { origin } : {} }),
      ["orders"],
    );
    assert.equal(r.status, 403);
  }
});
test("path traversal and external target injection are rejected", async () => {
  for (const segments of [
    ["..", "auth"],
    ["https:", "evil.example"],
    ["%2e%2e"],
    ["foo/bar"],
  ])
    assert.equal((await proxyApi(request("menus"), segments)).status, 400);
});
test("preserves pagination query, idempotency key, multipart boundary and Retry-After", async () => {
  global.fetch = async (url, options) => {
    assert.equal(new URL(url).search, "?page=2");
    assert.equal(options.headers.get("idempotency-key"), "retry-1");
    assert.equal(
      options.headers.get("content-type"),
      "multipart/form-data; boundary=fixture",
    );
    return new Response('{"error":{"code":"RATE_LIMIT"}}', {
      status: 429,
      headers: { "Retry-After": "60" },
    });
  };
  const r = await proxyApi(
    request("admin/uploads?page=2", {
      method: "POST",
      headers: {
        origin: "http://localhost:3000",
        "content-type": "multipart/form-data; boundary=fixture",
        "idempotency-key": "retry-1",
      },
      body: "fixture",
    }),
    ["admin", "uploads"],
  );
  assert.equal(r.status, 429);
  assert.equal(r.headers.get("retry-after"), "60");
  assert.equal(r.headers.get("cache-control"), "no-store");
});
test("does not follow upstream file or external redirects", async () => {
  global.fetch = async (url, options) => {
    assert.equal(options.redirect, "manual");
    return new Response(null, {
      status: 302,
      headers: { Location: "file:///" },
    });
  };
  const r = await proxyApi(request("auth/me"), ["auth", "me"]);
  assert.equal(r.status, 502);
  assert.equal(r.headers.get("location"), null);
});
