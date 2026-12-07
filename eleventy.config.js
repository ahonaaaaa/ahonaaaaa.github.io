import fs from "node:fs";
import path from "node:path";
// Eleventy configuration for Ahona Das's research website.
// Content lives in src/. Run `npx @11ty/eleventy --serve` to preview locally.

const SECTION_ORDER = [
  "education",
  "publications",
  "talks",
  "organising",
  "awards",
  "teaching",
  "service",
  "languages",
];

const SECTION_LABELS = {
  education: "Education",
  publications: "Publications & public writing",
  talks: "Conference presentations & talks",
  organising: "Panels & events organised",
  awards: "Awards & fellowships",
  teaching: "Teaching",
  service: "Service & community",
  languages: "Languages",
};

function toDate(value) {
  if (!value) return null;
  if (value instanceof Date) return value;
  // Accept "2026", "2026-08" and "2026-08-14".
  const s = String(value);
  if (/^\d{4}$/.test(s)) return new Date(`${s}-01-01T00:00:00Z`);
  if (/^\d{4}-\d{2}$/.test(s)) return new Date(`${s}-01T00:00:00Z`);
  return new Date(s);
}

function dateParts(value) {
  // Keep the precision the author gave: a year stays a year.
  if (!value) return { label: "", sort: 0 };
  if (value instanceof Date) {
    return {
      label: value.toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" }),
      sort: value.getTime(),
    };
  }
  const s = String(value);
  const d = toDate(s);
  let label = s;
  if (/^\d{4}-\d{2}/.test(s)) {
    label = d.toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });
  }
  return { label, sort: d ? d.getTime() : 0 };
}

export default function (eleventyConfig) {
  // Pages still in development: built only for the private preview (PREVIEW=1), never for the public site.
  const PREVIEW = process.env.PREVIEW === "1";
  const PRIVATE_URLS = ["/atlas/"];
  eleventyConfig.addGlobalData("preview", PREVIEW);
  eleventyConfig.addGlobalData("privateUrls", PRIVATE_URLS);
  // Embargo (Ahona, 2026-12-01): archival finds and unpublished arguments held back until after the PhD.
  // Flag items/photos with "embargo": true, or wrap page text in {% embargo %}…{% endembargo %}.
  // Public build: left out entirely. Preview: shown to the owner only, marked "Hidden from public".
  // To unhide later, delete the flag or the wrapper.
  const EMBARGO_NOTE = '<p class="embargo-note">Hidden from public until after the PhD</p>';
  eleventyConfig.addGlobalData("embargoNote", EMBARGO_NOTE);
  const EMBARGO_SRCS = new Set();
  eleventyConfig.addPairedShortcode("embargo", (content) => {
    if (PREVIEW) return `<div class="owner-only embargoed">${EMBARGO_NOTE}${content}</div>`;
    for (const m of content.matchAll(/src="(\/assets\/[^"]+)"/g)) EMBARGO_SRCS.add(m[1]);
    return "";
  });
  // Public build: photos that exist only in the preview's upload store (/_blob/...) are left out
  // until they are copied into src/assets, so the live site never shows a broken image.
  eleventyConfig.addFilter("publicAlbums", (albums) => (PREVIEW ? albums : (albums || [])
    .map((a) => ({ ...a, photos: (a.photos || []).filter((p) => !String(p.src).startsWith("/_blob/")) }))
    .filter((a) => a.photos.length)));
  // Gallery order (Ahona, 2026-12-03): newest first, but all "Conferences & Events" albums sit together
  // as one block, placed where the newest of them (ETH Zurich) falls.
  eleventyConfig.addFilter("galleryOrder", (albums) => {
    const byDate = [...(albums || [])].sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const isConf = (a) => /^Conferences/.test(a.group || "");
    const conf = byDate.filter(isConf);
    const out = [];
    let placed = false;
    for (const a of byDate) {
      if (isConf(a)) { if (!placed) { out.push(...conf); placed = true; } }
      else out.push(a);
    }
    return out;
  });
  eleventyConfig.addFilter("unembargoed", (items) => (PREVIEW ? items : (items || []).filter((i) => !i.embargo)));
  eleventyConfig.addFilter("publicLinks", (links) => (PREVIEW ? links : (links || []).filter((l) => !PRIVATE_URLS.includes(l.url))));
  // Standing rule (Ahona, 2026-11-26): every image in a post is the same size, except a header/title image
  // (an image that comes before the first paragraph of the post body).
  eleventyConfig.addTransform("uniformPostImages", function (content) {
    const out = this.page && this.page.outputPath;
    if (!out || !out.endsWith(".html") || !/[\/](writing|conferences)[\/][^\/]+[\/]index\.html$/.test(out)) return content;
    const a = content.indexOf("<article"), hEnd = content.indexOf("</header>", a), z = content.indexOf("</article>", a);
    if (a < 0 || hEnd < 0 || z < 0) return content;
    let body = content.slice(hEnd, z);
    const firstP = body.search(/<p[\s>]/);
    let i = 0;
    body = body.replace(/<img\b([^>]*)>/g, (m, attrs) => {
      i++;
      if (/class="[^"]*(rl-cover|share)/.test(attrs)) return m;
      if (i === 1 && (firstP < 0 || body.indexOf(m) < firstP)) return m.replace("<img", '<img data-header-img');
      if (/class="/.test(attrs)) return m.replace(/class="/, 'class="post-img ');
      return m.replace("<img", '<img class="post-img"');
    });
    return content.slice(0, hEnd) + body + content.slice(z);
  });

  // ISO 15919 letters with no precomposed form (m̐, r̥): wrap each in <span class="tl"> so base and mark
  // render together in the transliteration font instead of showing a missing-glyph box.
  eleventyConfig.addTransform("translitClusters", function (content) {
    const out = this.page && this.page.outputPath;
    if (!out || !out.endsWith(".html")) return content;
    let skip = 0;
    return content.split(/(<[^>]*>)/).map((part) => {
      if (part.startsWith("<")) {
        if (/^<(script|style)\b/i.test(part)) skip++;
        else if (/^<\/(script|style)/i.test(part)) skip = Math.max(0, skip - 1);
        return part;
      }
      if (skip || !/[\u0300-\u036f]/.test(part)) return part;
      return part.normalize("NFC").replace(/[A-Za-z][\u0300-\u036f]+/g, (m) => `<span class="tl">${m}</span>`);
    }).join("");
  });

  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });
  eleventyConfig.addPassthroughCopy({ "src/CNAME": "CNAME" });
  // Public build: remove the files of embargoed images that no public page uses, so they cannot be fetched by URL.
  eleventyConfig.on("eleventy.after", async ({ dir }) => {
    if (PREVIEW) return;
    const fs = await import("node:fs"), path = await import("node:path");
    const read = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
    const srcs = [];
    for (const i of read("src/_data/archive.json").items || []) if (i.embargo) for (const im of i.images || []) srcs.push(im.src);
    for (const a of read("src/_data/photoGallery.json").albums || []) for (const p of a.photos || []) if (p.embargo) srcs.push(p.src);
    srcs.push(...EMBARGO_SRCS);
    // Images of private posts (private: true) are dropped too, unless a public page uses them.
    for (const f of fs.readdirSync("src/writing/posts")) {
      if (!f.endsWith(".md")) continue;
      const t = fs.readFileSync(path.join("src/writing/posts", f), "utf8");
      if (!/^private:\s*true/m.test(t.split("\n---")[0])) continue;
      for (const m of t.matchAll(/\/assets\/[^"'\s)]+/g)) srcs.push(m[0]);
    }
    const html = [];
    const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) walk(f); else if (f.endsWith(".html")) html.push(fs.readFileSync(f, "utf8")); } };
    walk(dir.output);
    const all = html.join("\n");
    for (const s of srcs) { if (!s.startsWith("/assets/") || all.includes(s)) continue; const f = path.join(dir.output, s); if (fs.existsSync(f)) fs.unlinkSync(f); }
  });

  // Posts: everything in src/writing/posts. Drafts are never built.
  eleventyConfig.addPreprocessor("drafts", "*", (data) => {
    if (data.draft) return false;
    // Private posts (private: true): kept out of the public site; in the preview only the owner sees them.
    if (data.private && !PREVIEW) return false;
    // Scheduled posts: not built until their go-live date (a nightly rebuild publishes them).
    if (data.publish_at && new Date(data.publish_at) > new Date()) return false;
  });

  eleventyConfig.addCollection("posts", (api) =>
    api
      .getFilteredByGlob("src/writing/posts/*.md")
      .filter((p) => p.data.in_writing !== false && !["Translation", "Book reviews", "Conversations", "Illustration & Design"].includes(p.data.category))
      .sort((a, b) => b.date - a.date)
  );
  // Book reviews and interviews have their own pages.
  const byCategory = (api, cat) =>
    api.getFilteredByGlob("src/writing/posts/*.md").filter((p) => p.data.category === cat).sort((a, b) => b.date - a.date);
  eleventyConfig.addCollection("reviews", (api) => byCategory(api, "Book reviews"));
  eleventyConfig.addCollection("interviews", (api) => byCategory(api, "Conversations"));
  eleventyConfig.addCollection("translations", (api) => byCategory(api, "Translation").filter((p) => p.data.in_writing !== false));
  eleventyConfig.addCollection("illustration", (api) => byCategory(api, "Illustration & Design"));

  eleventyConfig.addCollection("syllabi", (api) =>
    api.getFilteredByGlob("src/resources/syllabi/*.md").filter((p) => !p.data.draft).sort((a, b) => b.date - a.date)
  );
  eleventyConfig.addCollection("readingLists", (api) =>
    api.getFilteredByGlob("src/resources/reading-lists/*.md").filter((p) => !p.data.draft).sort((a, b) => b.date - a.date)
  );
  eleventyConfig.addCollection("researchNotes", (api) =>
    api.getFilteredByGlob("src/research/notes/*.md").sort((a, b) => b.date - a.date)
  );

  // The CV is assembled from two places:
  //   1. src/cv/entries/*.md  (things that have no blog post)
  //   2. any post whose front matter has a `cv:` block
  // so publishing a conference post adds it to the CV automatically.
  const galleryFirst = (name) => {
    if (!name) return "";
    const dir = path.join("src/assets/img/events", name);
    if (!fs.existsSync(dir)) return "";
    const f = fs.readdirSync(dir).filter((x) => /\.(jpe?g|png|webp)$/i.test(x)).sort()[0];
    return f ? `/assets/img/events/${name}/${f}` : "";
  };
  // Thumbnail rule (Ahona, 2026-11-26): if a post carries its own images, its first local
  // embedded image is the thumbnail, unless `thumb_pin: true` keeps a hand-picked `thumb`.
  // Otherwise: `thumb`, then the first picture of its gallery.
  const firstBodyImage = (inputPath) => {
    try {
      const src = fs.readFileSync(inputPath, "utf8").replace(/^---[\s\S]*?\n---/, "");
      const m = src.match(/<img[^>]*\bsrc="(\/assets\/[^"]+)"/) || src.match(/!\[[^\]]*\]\((\/assets\/[^)\s]+)/);
      return m ? m[1] : "";
    } catch (e) { return ""; }
  };
  // Home carousel: Ahona's chosen order (Settings → Home page carousel order) first, then newest.
  eleventyConfig.addFilter("featuredFirst", (posts, featured) => {
    const list = (featured || []).map(f => (typeof f === "string" ? f : (f && f.post) || "")).filter(Boolean);
    if (!list.length) return posts;
    const picked = list.map(t => posts.find(p => p.data.title === t)).filter(Boolean);
    return picked.concat(posts.filter(p => !picked.includes(p)));
  });
  eleventyConfig.addFilter("postThumb", (p) => {
    if (!p || !p.data) return "";
    if (p.data.thumb && p.data.thumb_pin) return p.data.thumb;
    return firstBodyImage(p.inputPath) || p.data.thumb || galleryFirst(p.data.gallery);
  });
  // Related posts: same category, shared research themes and tags score highest.
  eleventyConfig.addFilter("relatedPosts", (pool, url, themePages, n = 8) => {
    const self = pool.find((p) => p.url === url);
    if (!self) return [];
    const themesOf = (p) => (themePages || []).filter((t) => t.posts.some((x) => x.url === p.url)).map((t) => t.slug);
    const mine = themesOf(self), tags = self.data.tags || [];
    const scored = pool.filter((p) => p.url !== url && !p.data.draft).map((p) => {
      let s = 0;
      if (p.data.category && p.data.category === self.data.category) s += 3;
      s += 2 * themesOf(p).filter((t) => mine.includes(t)).length;
      s += (p.data.tags || []).filter((t) => tags.includes(t) && t !== "posts").length;
      return { p, s };
    });
    scored.sort((a, b) => b.s - a.s || b.p.date - a.p.date);
    return scored.slice(0, n).map((x) => x.p);
  });

  // Theme pages: everything on the site under each research tag (see src/_data/themes.json).
  eleventyConfig.addCollection("themePages", (api) => {
    const all = api.getAll();
    const data = all[0] ? all[0].data : {};
    const themes = (data.themes && data.themes.themes) || [];
    const arch = (data.archive && data.archive.items) || [];
    const posts = api.getFilteredByGlob("src/writing/posts/*.md").filter((p) => !p.data.draft);
    const notes = api.getFilteredByGlob("src/research/notes/*.md").filter((p) => !p.data.draft);
    const entries = api.getFilteredByGlob("src/cv/entries/*.md").filter((e) => ["talks", "organising", "publications"].includes(e.data.section));
    const strip = (s) => String(s || "").replace(/<[^>]+>/g, "");
    return themes.map((t) => {
      const words = t.words.map((w) => w.toLowerCase());
      const hit = (text, own) => [].concat(own || []).includes(t.slug) || words.some((w) => strip(text).toLowerCase().includes(w));
      const pick = (list, f) => list.filter((x) => hit(f(x), x.data.themes));
      return {
        ...t,
        posts: pick(posts, (p) => [p.data.title, p.data.summary, (p.data.tags || []).join(" "), p.data.category, p.data.cv && p.data.cv.title].join(" ")),
        notes: pick(notes, (p) => [p.data.title, p.data.summary].join(" ")),
        talks: pick(entries, (e) => [e.data.title, e.data.venue, e.data.detail].join(" ")).sort((a, b) => { const k = (e) => (e.data.when instanceof Date ? e.data.when.toISOString() : String(e.data.when || "")); return k(b).localeCompare(k(a)); }),
        archive: arch.filter((i) => i.show !== false && !i.embargo && !i.pending && ((t.archive_kinds || []).includes(i.kind) || (t.archive_multilingual && (i.languages || []).length > 1) || hit([i.title, i.kind].join(" ")))),
      };
    });
  });
  eleventyConfig.addCollection("cvItems", (api) => {
    const items = [];
    for (const e of api.getFilteredByGlob("src/cv/entries/*.md")) {
      const d = e.data;
      const when = dateParts(d.when);
      items.push({
        section: d.section,
        title: d.title,
        role: d.role || "",
        venue: d.venue || "",
        place: d.place || "",
        when: d.when_label || when.label,
        sort: when.sort,
        link: d.link || "",
        postUrl: d.slides_page || "",
        certificate: d.certificate || "",
        thumb: d.thumb || "",
        detail: d.detail || "",
        fromPost: false,
      });
    }
    for (const p of api.getFilteredByGlob("src/writing/posts/*.md")) {
      // A post joins the CV when it has a `cv:` block, or automatically by category
      // (editorials, reviews and conversations always; essays and translations when published elsewhere).
      // `cv: false` keeps a post off the CV.
      let cv = p.data.cv;
      if (cv === false || p.data.draft || (p.data.private && !PREVIEW)) continue;
      if (!cv) {
        const cat = p.data.category || "";
        const elsewhere = !!(p.data.external_url || p.data.venue || p.data.publication);
        if (["Editorial", "Book reviews", "Conversations"].includes(cat) || (["Essays", "Translation"].includes(cat) && elsewhere)) {
          cv = { section: "publications", role: cat === "Editorial" ? "Editorial" : cat === "Book reviews" ? "Book review" : cat === "Conversations" ? "Interview" : cat === "Translation" ? "Translation" : "", venue: p.data.venue || p.data.publication || "" };
        } else if (cat === "Talks & workshops") {
          cv = { section: "talks", venue: p.data.venue || "" };
        } else continue;
      }
      const when = dateParts(cv.when || p.date);
      items.push({
        section: cv.section || "publications",
        title: cv.title || p.data.title,
        role: cv.role || "",
        venue: cv.venue || "",
        place: cv.place || "",
        when: cv.when_label || when.label,
        sort: when.sort,
        link: cv.link || p.data.external_url || p.url,
        postUrl: p.url,
        thumb: p.data.thumb || galleryFirst(p.data.gallery),
        detail: cv.detail || "",
        fromPost: true,
      });
    }
    return items.sort((a, b) => b.sort - a.sort);
  });

  eleventyConfig.addFilter("cvSections", (items) =>
    SECTION_ORDER.map((key) => ({
      key,
      label: SECTION_LABELS[key],
      items: items.filter((i) => i.section === key),
    })).filter((s) => s.items.length)
  );

  eleventyConfig.addFilter("shown", (items) => (items || []).filter((i) => i.show));
  eleventyConfig.addFilter("onArchivePage", (items) => (items || []).filter((i) => i.archive_page !== false && !(i.pending && !PREVIEW)));
  eleventyConfig.addFilter("hidden", (items) => (items || []).filter((i) => !i.show && !i.hero_only));
  eleventyConfig.addFilter("heroItems", (items) =>
    (items || []).filter((i) => (i.show || i.hero_only) && i.hero && !i.embargo).sort((a, b) => a.hero - b.hero)
  );
  eleventyConfig.addFilter("byDate", (items) =>
    [...(items || [])].sort((a, b) => (a.date?.sort || 0) - (b.date?.sort || 0))
  );
  eleventyConfig.addFilter("countItems", (groups) => (groups || []).reduce((n, g) => n + g.items.length, 0));
  // Atlas: items per decade and language. Uncertain dates are counted separately.
  eleventyConfig.addFilter("decadeTable", (items) => {
    const langs = ["Bengali", "Hindi", "Urdu", "English", "Hindustani"];
    const rows = {};
    for (const i of items) {
      if (i.undated) continue;
      const dec = Math.floor(i.date.sort / 10) * 10;
      rows[dec] ??= { decade: dec, total: 0, uncertain: 0, byLang: {} };
      rows[dec].total += 1;
      if (i.date.certainty !== "documented") rows[dec].uncertain += 1;
      for (const l of i.languages) if (langs.includes(l)) rows[dec].byLang[l] = (rows[dec].byLang[l] || 0) + 1;
    }
    const decs = Object.keys(rows).map(Number);
    const out = [];
    for (let d = Math.min(...decs); d <= Math.max(...decs); d += 10) out.push(rows[d] || { decade: d, total: 0, uncertain: 0, byLang: {} });
    return out;
  });
  // Atlas corpus (bibliographic rows): decades and places.
  eleventyConfig.addFilter("corpusDecades", (items) => {
    const rows = {};
    for (const i of items) {
      if (!i.year) continue;
      const dec = Math.floor(i.year / 10) * 10;
      rows[dec] ??= { decade: dec, total: 0, uncertain: 0, byKind: {} };
      rows[dec].total += 1;
      if (i.approx) rows[dec].uncertain += 1;
      rows[dec].byKind[i.kind] = (rows[dec].byKind[i.kind] || 0) + 1;
    }
    const decs = Object.keys(rows).map(Number);
    const out = [];
    for (let d = Math.min(...decs); d <= Math.max(...decs); d += 10) out.push(rows[d] || { decade: d, total: 0, uncertain: 0, byKind: {} });
    return out;
  });
  eleventyConfig.addFilter("corpusPlaces", (items) => {
    const m = {};
    for (const i of items) {
      const k = i.place || "Not recorded";
      m[k] ??= { place: k, items: [] };
      m[k].items.push(i);
    }
    return Object.values(m).sort((a, b) => (a.place === "Not recorded") - (b.place === "Not recorded") || b.items.length - a.items.length);
  });
  eleventyConfig.addFilter("maxOf", (arr, key) => Math.max(...(arr || []).map((x) => x[key] || 0)));
  eleventyConfig.addFilter("placeCounts", (items) => {
    const m = {};
    for (const i of items) {
      const k = i.place ? i.place.replace("Bhowanipore, ", "").replace("Benares; Nagpur", "Benares") : "Not recorded";
      m[k] ??= { place: k, items: [] };
      m[k].items.push(i);
    }
    return Object.values(m).sort((a, b) => b.items.length - a.items.length);
  });
  eleventyConfig.addFilter("unique", (arr) => [...new Set(arr)]);
  eleventyConfig.addFilter("onlineLast", (arr) => [...(arr || []).filter((x) => x !== "Online"), ...(arr || []).filter((x) => x === "Online")]);
  eleventyConfig.addFilter("concat", (a, b) => [...(a || []), ...(b || [])]);
  eleventyConfig.addFilter("uniqueBy", (arr, key) => { const seen = new Set(); return (arr || []).filter((x) => (seen.has(x[key]) ? false : seen.add(x[key]))); });
  eleventyConfig.addFilter("pluck", (arr, key) => (arr || []).map((x) => x[key]));
  eleventyConfig.addFilter("flatten", (arr) => (arr || []).flat());
  eleventyConfig.addFilter("postCategory", (posts) => posts.map((p) => p.data.category || "Writing"));
  eleventyConfig.addFilter("cvSection", (items, key) => items.filter((i) => i.section === key));
  eleventyConfig.addFilter("thisYear", () => String(new Date().getFullYear()));
  eleventyConfig.addFilter("limit", (arr, n) => (arr || []).slice(0, n));
  eleventyConfig.addFilter("where", (arr, key, val) => (arr || []).filter((x) => x[key] === val));
  eleventyConfig.addFilter("readableDate", (d) =>
    toDate(d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
  );
  eleventyConfig.addFilter("isoDate", (d) => toDate(d).toISOString().slice(0, 10));
  eleventyConfig.addFilter("year", (d) => toDate(d).getUTCFullYear());

  return {
    dir: { input: "src", includes: "_includes", data: "_data", output: "_site" },
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
  };
}
