import {copyFile, mkdir} from "node:fs/promises";
import {fileURLToPath} from "node:url";

// MapLibre 6's module worker imports a sibling shared module. Next's chunks
// change import.meta.url, so serve the installed pair at a stable same-origin URL.
const dist = new URL("../node_modules/maplibre-gl/dist/", import.meta.url);
const output = new URL("../public/vendor/maplibre/", import.meta.url);
await mkdir(output, {recursive: true});
for (const name of ["maplibre-gl-worker.mjs", "maplibre-gl-shared.mjs"]) {
  await copyFile(fileURLToPath(new URL(name, dist)), fileURLToPath(new URL(name, output)));
}
await copyFile(new URL("../node_modules/maplibre-gl/LICENSE.txt", import.meta.url), new URL("LICENSE.txt", output));
