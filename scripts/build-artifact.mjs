/* Bundelt het project terug tot één .jsx-bestand dat je in een
   Claude-artifact kunt plakken. React blijft extern (dat levert de
   artifact-omgeving zelf), JSX blijft JSX, al het andere wordt
   ingevouwen. Uitvoer: dist/jaarprognose.jsx */

import { build } from "esbuild";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const out = resolve(root, "dist/jaarprognose.jsx");

/* De artifact-sandbox kan geen Google Fonts CDN bereiken, dus de
   @import in styles.js (prima voor npm run dev) wordt hier vervangen
   door @font-face-regels met de fontbestanden zelf als base64 —
   afkomstig uit @fontsource/geist-sans en @fontsource/geist-mono.
   Alleen 400 en 600 worden meegenomen; dat dekt alle font-weights die
   de app gebruikt (400, 600, 640, 650 — de browser kiest de
   dichtstbijzijnde geladen face). @fontsource noemt de family "Geist
   Sans"; de CSS verwacht "Geist", dus die naam wordt hier overschreven. */
const GOOGLE_FONTS_IMPORT_RE =
  /@import url\('https:\/\/fonts\.googleapis\.com\/css2\?family=Geist[^']*'\);\n/;

async function fontFace(family, pkg, fileStem, weight) {
  const file = resolve(root, `node_modules/@fontsource/${pkg}/files/${fileStem}-${weight}-normal.woff2`);
  const b64 = (await readFile(file)).toString("base64");
  return `@font-face{font-family:'${family}';font-style:normal;font-weight:${weight};font-display:swap;src:url(data:font/woff2;base64,${b64}) format('woff2')}`;
}

await mkdir(dirname(out), { recursive: true });

await build({
  entryPoints: [resolve(root, "src/App.jsx")],
  bundle: true,
  format: "esm",
  jsx: "preserve",
  external: ["react", "react-dom"],
  outfile: out,
  logLevel: "info",
  banner: {
    js: `/* Gegenereerd met \`npm run artifact\` — niet met de hand aanpassen.
   De bron staat in src/. Draai \`npm test\` voordat je dit bestand vervangt. */`,
  },
});

/* esbuild laat per module een eigen `import React<n>` staan, en modules
   zonder JSX (zoals hooks) laten een losse `import { x } from "react"`
   zonder default staan. Beide zijn los geldig, maar één import bovenaan
   is netter en veiliger voor de artifact-loader. Hieronder worden ze
   samengevouwen tot één import, met aliassen voor de genummerde namen
   die in de code blijven staan. */
let code = await readFile(out, "utf8");

const defaultImportRe = /^import\s+(React\d*)\s*(?:,\s*\{([^}]*)\})?\s*from\s*"react";\s*$/gm;
const namedOnlyImportRe = /^import\s*\{([^}]*)\}\s*from\s*"react";\s*$/gm;
const defaults = new Set();
const named = new Set();
let m;
while ((m = defaultImportRe.exec(code)) !== null) {
  defaults.add(m[1]);
  if (m[2]) m[2].split(",").map((x) => x.trim()).filter(Boolean).forEach((x) => named.add(x));
}
while ((m = namedOnlyImportRe.exec(code)) !== null) {
  m[1].split(",").map((x) => x.trim()).filter(Boolean).forEach((x) => named.add(x));
}
if (defaults.size || named.size) {
  code = code.replace(defaultImportRe, "").replace(namedOnlyImportRe, "");
  const aliases = [...defaults].filter((d) => d !== "React");
  const header =
    `import React${named.size ? `, { ${[...named].join(", ")} }` : ""} from "react";\n` +
    (aliases.length ? aliases.map((a) => `const ${a} = React;`).join("\n") + "\n" : "");
  code = header + code.replace(/^\s*\n/, "");
}

/* zorg dat er precies één default export overblijft */
if (!/export\s+default/.test(code)) {
  const d = code.match(/export\s*\{\s*([A-Za-z0-9_$]+)\s+as\s+default\s*\}/);
  if (d) code = code.replace(d[0], `export default ${d[1]}`);
}

/* Google Fonts @import vervangen door ingevouwen fontbestanden (zie
   uitleg bovenaan dit bestand). */
if (GOOGLE_FONTS_IMPORT_RE.test(code)) {
  const faces = (
    await Promise.all([
      fontFace("Geist", "geist-sans", "geist-sans-latin", 400),
      fontFace("Geist", "geist-sans", "geist-sans-latin", 600),
      fontFace("Geist Mono", "geist-mono", "geist-mono-latin", 400),
      fontFace("Geist Mono", "geist-mono", "geist-mono-latin", 600),
    ])
  ).join("\n");
  code = code.replace(GOOGLE_FONTS_IMPORT_RE, faces + "\n");
} else {
  console.warn("\nWaarschuwing: geen Google Fonts @import gevonden om te vervangen door ingevouwen fonts.");
}

await writeFile(out, code);

const overgebleven = (code.match(/^import\s/gm) || []).length;
console.log(`\nKlaar: dist/jaarprognose.jsx (${overgebleven} import-regel${overgebleven === 1 ? "" : "s"})`);
