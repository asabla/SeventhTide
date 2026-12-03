// Every illustration in the game is an engine texture. The same URLs are used
// by the accessible ledger view, so neither presentation can drift from art.
const files = import.meta.glob<string>("../assets/*.{webp,jpg,png}", {
  eager: true,
  query: "?url",
  import: "default",
});
export const textures = Object.entries(files).map(([path, url]) => ({
  name: path.split("/").at(-1) ?? path,
  key: new URL(url, document.baseURI).pathname.split("/").at(-1) ?? url,
  url,
}));
const keys = new Map(textures.map(({ name, key }) => [name, key]));
export function textureKey(name: string) {
  return keys.get(name) ?? name;
}
