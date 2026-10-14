# Storefront content and newsletter

- Product grids show up to eight products in two columns on phones, three on small screens and four on desktop. Decorative carousel indicators have been removed.
- **Admin → Store sections** manages the sections below the homepage product grids. The first installation adds a “Build your setup” section. Edit English, French and Arabic text, image URL, button destination, position and visibility. Missing translations fall back to English. Deleting all sections leaves the homepage empty of custom sections; defaults are not re-created.
- **Admin → Settings → Homepage Sections** links to the same editor.
- Newsletter signup saves a normalized email, language and first subscription time in `newsletter_subscribers`. Duplicate addresses are idempotent. Success appears only after the server confirms the database write. Signup itself sends no email and promises no discount.
- **Admin → Newsletter** lists subscribers and exports the filtered list to CSV. This list is separate from customer accounts and the pre-existing marketing audience.
- **Admin → Settings → Email (SMTP)** has mailboxes by function: Reply / Authentication (verification, password resets, admin invitations), Support (order/return contact messages and Reply-To), Contact (general contact messages), Orders (order notifications), and Marketing (campaigns). Each mailbox has its own username, password, sender name, sender address, host, port and TLS setting. Unconfigured functions use the fallback SMTP settings; configured mailbox failures are not silently retried with another sender. Saved sender profiles are no longer displayed.
- Save each mailbox with its own Save button. Blank passwords retain that mailbox’s existing password, never another mailbox’s. Test each configured mailbox using its test-recipient field. No email is sent just by saving settings.
- The contact form sends general/partnership messages through Contact and order/return questions through Support, to that configured mailbox. The customer address is Reply-To, not an SMTP identity. Inputs are validated and each email address is limited to one submission per minute.
- SMTP passwords are masked in API responses and retained when the password field is blank. Mailboxes are stored server-side in SQLite alongside existing SMTP settings. Protect database backups as credentials are stored there.
- The existing Send test email action is admin-only and sends to the entered recipient. No email is sent when saving a mailbox. SMTP TLS certificate verification is enabled.

Validation: `node --test tests/store-content.test.cjs`; `npx tsc --noEmit`.
