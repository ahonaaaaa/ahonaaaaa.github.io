// Each .md file in this folder becomes its own page under /resources/reading-lists/.
export default {
  layout: "post.njk",
  back: { url: "/resources/#reading-lists", label: "← All reading lists" },
  eleventyComputed: {
    permalink: (data) => (data.draft ? false : `/resources/reading-lists/${data.page.fileSlug}/`),
  },
};
