# Ahona Das · research website

A free static site built with [Eleventy](https://www.11ty.dev/) and hosted on GitHub Pages. Every push to `main` rebuilds and publishes the site in about a minute (see the Actions tab).

**This repository is public.** Anyone can read every file in it and its full history, so only put things here that are ready to be on the website. Unfinished work, drafts and material held back until after the PhD are kept outside this repository.

## Everyday editing (no code)

**Add a file:** open the folder on github.com (for example `src/assets/img/archive/`), choose **Add file → Upload files**, drop the files in and press **Commit changes**. Files must be under 25 MB each when uploaded through the browser.

**Change a page:** open the file on github.com, press the pencil icon, edit, and press **Commit changes**.

Use [Pages CMS](https://app.pagescms.org): sign in with GitHub and open this repository.

- **Add a talk, review or post:** Writing → New. To put it on the CV, fill in "Show on CV". The CV page, the homepage lists and the printable CV all update by themselves.
- **Add a CV line with no post** (an award, a course you taught): CV entries → New.
- **Drafts:** a draft saved here is hidden from the site pages but can still be read in this public repository. Keep real drafts elsewhere until they are ready.
- **Archive items:** Archive items. An item only appears when `show` is true. Keep `reviewed: false` on any observation you have not checked yet; it shows an "awaiting review" tag.

## The CV PDF

Open /cv/ and press **Save as PDF / print**. The print layout hides the menu and links, so the PDF always matches the site. There is no home address or phone number anywhere on the site.

## Where things live

| What | File |
| --- | --- |
| Name, email, menu | `src/_data/site.json` |
| Research areas and themes | `src/_data/research.json` |
| Archive catalogue and credits | `src/_data/archive.json` |
| Posts and external writing | `src/writing/posts/*.md` |
| CV lines without a post | `src/cv/entries/*.md` |
| Colours and type | `src/assets/css/site.css` |

## Rules this site keeps

- Archive images: published before 1931 (or out of copyright under Indian law), always credited to the holding library and shelfmark. Rekhta scans are linked, never re-hosted.
- Notes from the private Obsidian vault are never copied into this repository.
- Every statement about an archive item is marked documented, inferred, uncertain or Ahona's reading, and names its source.

## Run it locally

```
npm install
npm start        # preview at http://localhost:8080
npm run build    # writes the site to _site/
```
