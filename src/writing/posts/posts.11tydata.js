// Every file in this folder is a piece of writing.
// Pieces published elsewhere (external_url) get no page of their own: their cards link out.
export default {
  layout: "post.njk",
  tags: [],
  eleventyComputed: {
    permalink: (data) => (data.external_url ? false : data.permalink || `/writing/${data.page.fileSlug}/`),
  },
};
