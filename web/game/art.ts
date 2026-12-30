const all = import.meta.glob<string>(
  "../assets/{*,waterline/*}.{webp,jpg,png}",
  {
    eager: true,
    query: "?url",
    import: "default",
  },
);
export const assets = Object.entries(all).map(([name, url]) => ({
  name: name.split("/").at(-1) ?? name,
  url,
}));
