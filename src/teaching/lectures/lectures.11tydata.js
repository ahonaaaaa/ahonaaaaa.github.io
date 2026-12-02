// Each .md file here is a lecture page under /teaching/<slug>/ (slides from a gallery folder in src/assets/img/events/).
export default {
  layout: "post.njk",
  back: { url: "/teaching/", label: "← Teaching" },
  gallery_layout: "stack",
  eleventyComputed: {
    permalink: (data) => (data.draft ? false : `/teaching/${data.page.fileSlug}/`),
  },
};
