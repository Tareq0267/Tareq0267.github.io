/**
 * Bundles the two line drawings into us/hairline.js:  node us/tools/hairline.mjs
 *
 * The drawings are us/hairline/ledge.js and us/hairline/album.js, run on the
 * untouched Hairline kernel (@lucasmarkes/hairline, from the hairline-create
 * skill). One plain script, so the page still opens straight from disk.
 */
import { readFileSync, writeFileSync } from "node:fs";

const at = (p) => new URL(p, import.meta.url);
const read = (p) => readFileSync(at(p), "utf8").replace(/\r\n/g, "\n").trim();
const figure = (name) => `(() => {\nconst hairline = (f) => { window.HAIRLINE[f.name] = f; };\n${read(`../hairline/${name}.js`)}\n})();\n`;
writeFileSync(at("../hairline.js"), `/* Made by us/tools/hairline.mjs. Edit us/hairline/*.js and run it again. */
${read("../hairline/kernel.js")}
window.HAIRLINE = {};
${figure("ledge")}${figure("album")}`);
console.log("us/hairline.js written");
