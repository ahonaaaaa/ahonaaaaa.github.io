// Lists the images in src/assets/img/fragments/ for the Archive page's Fragments gallery.
// Add a .txt file with the same name to give an image a caption (source, date).
import fs from "node:fs";
import path from "node:path";
const ROOT = "src/assets/img/fragments";
export default function () {
  if (!fs.existsSync(ROOT)) return [];
  return fs.readdirSync(ROOT).filter((f) => /\.(jpe?g|png|webp)$/i.test(f)).sort().map((f) => {
    const txt = path.join(ROOT, f.replace(/\.[^.]+$/, ".txt"));
    return { src: `/assets/img/fragments/${f}`, caption: fs.existsSync(txt) ? fs.readFileSync(txt, "utf8").trim() : "" };
  });
}
