// Lists the photos in each folder under src/assets/img/events/ so pages can show them.
// To add photos: drop .jpg/.png/.webp files into src/assets/img/events/<gallery-name>/.
// Files are shown in name order; a matching .txt file (same name) is used as its caption.
import fs from "node:fs";
import path from "node:path";

const ROOT = "src/assets/img/events";

export default function () {
  const out = {};
  if (!fs.existsSync(ROOT)) return out;
  for (const dir of fs.readdirSync(ROOT)) {
    const full = path.join(ROOT, dir);
    if (!fs.statSync(full).isDirectory()) continue;
    out[dir] = fs
      .readdirSync(full)
      .filter((f) => /\.(jpe?g|png|webp)$/i.test(f))
      .sort()
      .map((f) => {
        const txt = path.join(full, f.replace(/\.[^.]+$/, ".txt"));
        return {
          src: `/assets/img/events/${dir}/${f}`,
          caption: fs.existsSync(txt) ? fs.readFileSync(txt, "utf8").trim() : "",
        };
      });
  }
  return out;
}
