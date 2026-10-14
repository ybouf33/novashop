# Ameex delivery

Open **Admin → Integrations → Ameex.ma delivery** to save the API ID and API key and enable automatic parcel creation. The key is masked and is never returned by the settings endpoint or put in storefront settings/local storage. A blank key field preserves the existing key.

The supplied test credentials are configured locally in the ignored `.env.local` file. For another deployment, save credentials in the admin panel or set these server environment variables:

```text
AMEEX_API_ID=your-id
AMEEX_API_KEY=your-key
AMEEX_ENABLED=true
```

Saved admin settings take precedence over environment variables. Test keys create sandbox parcels; replace the key with a production key for real delivery. Restart the server after changing environment variables.

## Accepting orders

- Accept an order from Orders, its detail page, or the Ameex page.
- The checkout city is matched against Ameex's city list. If it cannot be matched exactly, choose its delivery city under **Admin → Ameex → Parcels**.
- Receiver, phone, address, products, quantities and order number come from the saved order. Optional delivery comments can be entered on the Ameex page.
- Cash on Delivery sends the complete order total as `cod`. This requires the store currency to be MAD. Other payment methods send zero; verify payment using the store's normal payment process before accepting.
- The server creates a SIMPLE parcel, saves its code, then accepts the order and reserves stock. The order's carrier and tracking number update together with acceptance.
- Creation errors leave the order pending. A known rejection can be corrected and retried. A timeout or unclear response blocks automatic retries to avoid duplicate parcels.
- For unclear results, check Ameex by order number. Link an existing code (the server verifies its order number), or confirm that no parcel exists to permit another attempt after at least one minute.

The Ameex page includes all store orders, live delivery badges for linked parcels, delivery-state filters, single tracking, bulk tracking, bulk parcel information, city coverage and the full status catalog. The supplied endpoints operate on known parcel codes; this does not import unrelated orders created directly in the carrier account. Bulk requests accept up to 100 codes, separated by commas or new lines. Tracking is fetched on demand with a 30-second cache and shown as a readable progress timeline. Customer order lookup and account detail pages resolve the exact saved parcel code; manually entered legacy codes must match the Ameex order number. Delivery status is updated for display without writing order status, reserving stock, or issuing refunds. When Ameex is unavailable, a last-known update is clearly marked stale. The newest chronological carrier event determines progress, even if an earlier event said delivered. Carrier settlement and return events are never treated as customer refunds. Cancelling a store order does not cancel a parcel in Ameex.

## Validation

```sh
node --test tests/ameex.test.cjs
npx tsc --noEmit --incremental false
```

Tests use a temporary SQLite database and mocked network calls. They cover field mapping, COD amounts, stock changes, concurrent submissions, failures, uncertain responses, reconciliation and credential masking. Ameex's live sandbox was separately checked for cities, statuses, creation, tracking, bulk tracking and bulk information.
