// Server-side relay: the browser only sees first-party cookies on the frontend origin.
export async function proxyApi(
  request: Request,
  segments: string[],
): Promise<Response> {
  const incoming = new URL(request.url);
  const mutation = !["GET", "HEAD"].includes(request.method);
  if (mutation && request.headers.get("origin") !== incoming.origin) {
    return Response.json(
      { message: "Origin permintaan tidak diizinkan." },
      { status: 403 },
    );
  }
  if (
    !segments.length ||
    segments.some((part) => !/^[a-zA-Z0-9_-]+$/.test(part))
  ) {
    return Response.json({ message: "Path API tidak valid." }, { status: 400 });
  }
  const backend = new URL(
    process.env.API_BACKEND_BASE_URL || "https://makanan.fronli.my.id/api/v1",
  );
  const target = new URL(
    `${backend.pathname.replace(/\/$/, "")}/${segments.map(encodeURIComponent).join("/")}${incoming.search}`,
    backend.origin,
  );
  const headers = new Headers();
  for (const name of [
    "content-type",
    "accept",
    "idempotency-key",
    "origin",
    "x-csrf-token",
  ]) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  const session = request.headers
    .get("cookie")
    ?.split(";")
    .map((v) => v.trim())
    .find((v) => v.startsWith("session_token="));
  if (session) headers.set("cookie", session);
  try {
    const upstream = await fetch(target, {
      method: request.method,
      headers,
      body: mutation ? await request.arrayBuffer() : undefined,
      redirect: "manual",
      cache: "no-store",
      signal: request.signal,
    });
    // Never redirect browser requests to an upstream origin or an unsafe URL.
    if (upstream.status >= 300 && upstream.status < 400) {
      return Response.json(
        { message: "Server API mengembalikan redirect yang tidak didukung." },
        { status: 502 },
      );
    }
    const output = new Headers({ "Cache-Control": "no-store" });
    for (const name of ["content-type", "retry-after"]) {
      const value = upstream.headers.get(name);
      if (value) output.set(name, value);
    }
    const localHttp =
      incoming.protocol === "http:" &&
      ["localhost", "127.0.0.1", "[::1]"].includes(incoming.hostname) &&
      process.env.NODE_ENV !== "production";
    for (const cookie of upstream.headers.getSetCookie()) {
      if (!cookie.startsWith("session_token=")) continue;
      const attributes = cookie
        .split(";")
        .map((v) => v.trim())
        .filter(
          (v) =>
            !/^(domain|path)=/i.test(v) &&
            !(localHttp && /^(secure$|samesite=)/i.test(v)),
        );
      attributes.push("Path=/");
      if (!attributes.some((v) => /^httponly$/i.test(v)))
        attributes.push("HttpOnly");
      if (localHttp) attributes.push("SameSite=Lax");
      output.append("Set-Cookie", attributes.join("; "));
    }
    return new Response(
      request.method === "HEAD" || upstream.status === 204
        ? null
        : upstream.body,
      { status: upstream.status, headers: output },
    );
  } catch {
    return Response.json(
      { message: "Tidak dapat terhubung ke server API. Coba kembali nanti." },
      { status: 502 },
    );
  }
}
