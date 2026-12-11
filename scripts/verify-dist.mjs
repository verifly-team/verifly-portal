import { readFile, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, resolve, sep } from "node:path";

const distDir = resolve(process.cwd(), "dist");

const requiredFiles = [
  ".nojekyll",
  "REVISION",
  "index.html",
  "styles.css",
  "script.js",
  "assets/favicon.png",
  "assets/editorial-archive.png",
  "assets/regional-network.png",
  "assets/authentication-layer.png",
  "assets/fonts/harmonyos-sans-sc-medium.woff2",
  "assets/fonts/LICENSE-HarmonyOS-Sans.txt",
];

for (const file of requiredFiles) {
  const info = await stat(resolve(distDir, file)).catch(() => null);
  if (!info?.isFile() || info.size === 0) {
    throw new Error(`Missing or empty build file: ${file}`);
  }
}

for (const path of [".git", ".github", "tests"]) {
  const info = await stat(resolve(distDir, path)).catch(() => null);
  if (info) throw new Error(`Build output must not contain ${path}`);
}

const revision = (await readFile(resolve(distDir, "REVISION"), "utf8")).trim();
if (!revision) throw new Error("dist/REVISION is empty");
if (process.env.GITHUB_SHA && revision !== process.env.GITHUB_SHA) {
  throw new Error(`REVISION ${revision} does not match ${process.env.GITHUB_SHA}`);
}

const mimeByExtension = new Map([
  [".html", "text/html; charset=utf-8"],
  [".js", "text/javascript; charset=utf-8"],
  [".css", "text/css; charset=utf-8"],
  [".png", "image/png"],
  [".woff2", "font/woff2"],
  [".txt", "text/plain; charset=utf-8"],
]);

const server = createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(
      new URL(request.url ?? "/", "http://127.0.0.1").pathname,
    );
    const relativePath = pathname === "/" ? "index.html" : pathname.slice(1);
    const filePath = resolve(distDir, relativePath);
    if (!filePath.startsWith(`${distDir}${sep}`)) {
      response.writeHead(403).end("Forbidden");
      return;
    }
    const body = await readFile(filePath);
    response.writeHead(200, {
      "Content-Type":
        mimeByExtension.get(extname(filePath).toLowerCase()) ??
        "application/octet-stream",
      "Content-Length": body.byteLength,
    });
    response.end(body);
  } catch {
    response.writeHead(404).end("Not found");
  }
});

await new Promise((resolveListen, rejectListen) => {
  server.once("error", rejectListen);
  server.listen(0, "127.0.0.1", resolveListen);
});

const address = server.address();
if (!address || typeof address === "string") {
  server.close();
  throw new Error("Could not start static verification server");
}
const base = `http://127.0.0.1:${address.port}`;

function collectLocalReferences(source, pageUrl, patterns) {
  const references = new Set();
  for (const pattern of patterns) {
    for (const match of source.matchAll(pattern)) {
      const value = match[1];
      if (
        !value ||
        value.startsWith("data:") ||
        value.startsWith("#") ||
        /^[a-z][a-z0-9+.-]*:/i.test(value)
      ) {
        continue;
      }
      references.add(new URL(value, pageUrl).pathname);
    }
  }
  return references;
}

async function fetchOk(pathname) {
  const response = await fetch(new URL(pathname, base));
  if (!response.ok) {
    throw new Error(`GET ${pathname} -> ${response.status}`);
  }
  return response;
}

try {
  const response = await fetchOk("/");
  const html = await response.text();
  if (!html.includes("VERIFLY") || !html.includes('id="top"')) {
    throw new Error("index.html does not look like the VERIFLY site");
  }

  const references = collectLocalReferences(html, new URL("/", base), [
    /<script\b[^>]*\bsrc="([^"]+)"/g,
    /<link\b[^>]*\bhref="([^"]+)"/g,
    /<img\b[^>]*\bsrc="([^"]+)"/g,
  ]);
  if (!references.size) throw new Error("index.html has no referenced assets");

  let bundle = "";
  for (const reference of references) {
    const asset = await fetchOk(reference);
    const body = await asset.text();
    if (!body) throw new Error(`${reference} is empty`);
    if (reference.endsWith(".js") || reference.endsWith(".css")) bundle += body;
    if (reference.endsWith(".css")) {
      const cssReferences = collectLocalReferences(
        body,
        new URL(reference, base),
        [/url\(\s*["']?([^"')]+)["']?\s*\)/g],
      );
      for (const cssReference of cssReferences) {
        await fetchOk(cssReference);
      }
    }
  }

  for (const marker of ["languageButtons", "partnershipForm", "HarmonyOS Sans SC"]) {
    if (!bundle.includes(marker) && !html.includes(marker)) {
      throw new Error(`Build output is missing ${marker}`);
    }
  }

  const liveRevision = (await (await fetchOk("/REVISION")).text()).trim();
  if (liveRevision !== revision) {
    throw new Error(`Served REVISION ${liveRevision} does not match ${revision}`);
  }

  console.log(`ok   static site and assets (${revision.slice(0, 12)})`);
} finally {
  await new Promise((resolveClose) => server.close(resolveClose));
}
