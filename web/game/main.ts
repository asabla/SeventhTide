import { landscapePresentation } from "./layout.ts";
const url = new URL(location.href);
if (landscapePresentation(url.searchParams.get("presentation")) === "ledger") {
  const ledger = new URL("ledger.html", location.href);
  ledger.search = location.search;
  ledger.hash = location.hash;
  location.replace(ledger);
} else {
  const ledgerLink = document.querySelector<HTMLAnchorElement>(
    "#orientation-ledger",
  );
  if (ledgerLink) {
    const ledger = new URL("ledger.html", location.href);
    ledger.search = location.search;
    ledger.searchParams.set("presentation", "ledger");
    ledger.hash = location.hash;
    ledgerLink.href = ledger.href;
  }
  const access = (event: KeyboardEvent) => {
    if (event.key === "F2") {
      event.preventDefault();
      ledgerLink?.click();
    }
  };
  window.addEventListener("keydown", access);
  if (import.meta.hot)
    import.meta.hot.dispose(() =>
      window.removeEventListener("keydown", access),
    );
  await import("./launch.ts");
}
