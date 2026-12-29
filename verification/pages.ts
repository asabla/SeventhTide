import { stripTypeScriptTypes } from "node:module";
import {
  readFile,
  access,
  copyFile,
  writeFile,
  readdir,
} from "node:fs/promises";
import { createHash } from "node:crypto";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";

const root = new URL("../web/dist/", import.meta.url);
for (const name of ["index.html", "ledger.html", "hand.html"]) {
  const page = await readFile(new URL(name, root), "utf8");
  for (const [, ref] of page.matchAll(/(?:src|href)="([^"]+)"/g)) {
    if (!ref || ref.startsWith("#") || ref.startsWith("https://")) continue;
    const url = new URL(ref, root);
    assert(
      url.href.startsWith(root.href),
      name + " leaves the project path at " + ref,
    );
    await access(url);
  }
}

const source = new URL("./offline/", import.meta.url);
for (const name of [
  "game.webmanifest",
  "compass-192.png",
  "compass-512.png",
  "install.js",
])
  await copyFile(new URL(name, source), new URL(name, root));
for (const name of ["index.html", "hand.html", "ledger.html"]) {
  const url = new URL(name, root);
  const html = await readFile(url, "utf8");
  assert.ok(html.includes("</head>"));
  await writeFile(
    url,
    html.replace(
      "</head>",
      `<link rel="manifest" href="./game.webmanifest">
    <link rel="apple-touch-icon" href="./compass-192.png">
    <script defer src="./install.js"></script>
  </head>`,
    ),
  );
}

const files: Record<string, string> = {};
for (const entry of await readdir(root, {
  recursive: true,
  withFileTypes: true,
})) {
  if (!entry.isFile() || entry.name === "worker.js") continue;
  const path = join(entry.parentPath, entry.name);
  const name = relative(fileURLToPath(root), path).split(sep).join("/");
  files[name] =
    "sha256-" +
    createHash("sha256")
      .update(await readFile(path))
      .digest("base64");
}
const worker = stripTypeScriptTypes(
  await readFile(new URL("worker.ts", source), "utf8"),
);
const content =
  "const files = " +
  JSON.stringify(files, Object.keys(files).toSorted()) +
  ";\n" +
  worker;
const id = createHash("sha256").update(content).digest("hex");
await writeFile(
  new URL("worker.js", root),
  'const buildId = "' + id + '";\n' + content,
);
console.log("Prepared", Object.keys(files).length, "offline resources.");
