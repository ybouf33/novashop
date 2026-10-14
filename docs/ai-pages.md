# Pages editor

Open Admin → Content → Pages. About, Shipping, Returns, Privacy, Terms and Careers have editable content; interactive commerce and account pages retain their dedicated interfaces. New pages use `/pages/your-slug`.

1. Select a page and language (English, French or Arabic).
2. Describe the page idea. Expand VegasTech store context to add facts specific to this page.
3. Generate a draft using the configured AI provider in Integrations (OpenAI, Google AI or OpenRouter).
4. Edit and preview the result. Resolve any placeholders and verify your policies.
5. Save Draft to keep changes private, or Publish Page to update the storefront.

The default identity is VegasTech and https://www.vegastech.store/. Generation adds catalog categories, currency and support details from the local store settings. It does not scrape the website at runtime, send customer records, or invent business policies. Public website text available during implementation was limited; no delivery/return promises have been inferred from it.

Draft and published snapshots are stored separately in `managed_pages`. Saving a draft never changes the live version. English is the fallback when the requested language is unpublished. Unpublish removes that language’s live version; built-in routes return to their original content if no published fallback exists, while new routes return 404. Published page metadata and sitemap entries reflect the indexing setting. New pages can be linked from store sections; navigation links are not added automatically.

Content uses escaped text with `##` headings and `-` lists, not arbitrary HTML. AI requests are authenticated, time limited and validated; API keys remain server-side. Generation changes only the editor until Save or Publish is selected.
