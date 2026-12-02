// Each .md file in this folder becomes its own page under /teaching/syllabi/.
export default {
  layout: "post.njk",
  back: { url: "/teaching/#syllabi", label: "← All syllabi" },
  eleventyComputed: {
    permalink: (data) => (data.draft ? false : `/teaching/syllabi/${data.page.fileSlug}/`),
  },
};
