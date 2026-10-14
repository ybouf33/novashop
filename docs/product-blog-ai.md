# Product blog generator

Open **Admin → Blog → Product → Blog AI**, or use the generator link on New Article.

1. Search for and choose a catalog product.
2. Describe the article idea.
3. Generate with Puter. Its sign-in and free account allowance are required; usage beyond that allowance is governed by Puter. There is no server-side paid AI fallback in this workflow.
4. An English source article is generated first, then translated into every active language configured in the app. Each language has a progress indicator and editable title, excerpt, headings and paragraphs.
5. Save only once every language is ready. The server validates every version and saves all versions in one transaction as a private draft. Review/publish in the normal article editor.

The provider receives only product details and the merchant’s idea. AI image URLs are ignored: the server attaches real photos from the selected product to the cover and body. Images are retained across languages and when the English article is edited. Product-generated articles skip the legacy paid auto-translation fallback when saved in the regular editor.

The storefront language switcher retrieves stored translations immediately; it does not call AI for shoppers. Newly enabled languages after generation require regenerating translations. If generation fails, partial versions remain in the editor for review but cannot be saved as a complete multilingual draft. No draft is automatically published.

Puter information: https://docs.puter.com/user-pays-model/
Tests use isolated SQLite and mocked services; no real Puter account request is made by the tests.
