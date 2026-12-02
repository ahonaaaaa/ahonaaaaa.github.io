// Research notes: short posts about aspects of the research (archive trips, sources, methods).
export default {
  layout: "post.njk",
  back: { url: "/resources/#notes", label: "← My notes" },
  eleventyComputed: {
    permalink: (data) => `/research/notes/${data.page.fileSlug}/`,
  },
};
