import { readFile, access } from "node:fs/promises";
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
