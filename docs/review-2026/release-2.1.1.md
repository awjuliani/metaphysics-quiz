# Search and discovery in v2.1.1

The homepage title is **What’s Your Metaphysics? | Quiz, Catalog & Map**. Each of the ten current pages has a distinct title and description in its HTML. The visible headings, navigation labels, questions and scoring are unchanged.

The [search metadata](../../scripts/search.js) supplies the public page list, canonical URLs and sitemap at build time. Links to comparisons, map selections and individual results still work. Each points search engines to its main page. The homepage and quiz also describe the site, quiz and author in JSON-LD.

The sitemap contains only the current edition. The first edition remains available under `/v1/`. Crawlers can still read its `noindex` directive.

## After publishing

1. Check [robots.txt](https://metaphysicsquiz.com/robots.txt) and the [sitemap](https://metaphysicsquiz.com/sitemap.xml) on the public domain.
2. Verify ownership in [Google Search Console](https://search.google.com/search-console) and [Bing Webmaster Tools](https://www.bing.com/webmasters/). Submit `https://metaphysicsquiz.com/sitemap.xml` in each.
3. Inspect the homepage and quiz in Search Console. Check that the selected canonical URLs match the sitemap and that the current pages are eligible for indexing.

See the [Pages release guide](release-automation.md) for deployment and recovery.
