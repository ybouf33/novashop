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
- The checkout city is matched against Ameex's city list: an exact address line wins, then a line that starts with the city name followed by a postal code, and when a commune and its province both match the more specific one is used. If nothing matches, choose the delivery city under **Admin → Ameex → Parcels** before accepting.
- Receiver, phone, address, products, quantities and order number come from the saved order. Optional delivery comments can be entered on the Ameex page.
- Cash on Delivery sends the complete order total as `cod`. This requires the store currency to be MAD. Other payment methods send zero; verify payment using the store's normal payment process before accepting.
- The server creates a SIMPLE parcel, saves its code, then accepts the order and reserves stock. The order's carrier and tracking number update together with acceptance.
- Ameex selects the expéditeur from the `business` field, which the server fills with the API id (the sender/business id on the account). A name entered under **Admin → Ameex → Paramètres** is sent along as the sender label and overrides it per parcel; it does not replace Ameex's business profile. If the account has no sender profile at all, create it in the Ameex dashboard.
- Before accepting against a saved parcel code, the server asks Ameex whether that parcel still exists for this order. A parcel Ameex no longer has (deleted, or a reset sandbox) is created again; a code that belongs to another order blocks acceptance until it is reconciled. An unreachable check keeps the saved code so a parcel is never duplicated.
- Creation errors leave the order pending. A known rejection can be corrected and retried. A timeout or unclear response blocks automatic retries to avoid duplicate parcels.
- For unclear results, check Ameex by order number. Link an existing code (the server verifies its order number), or confirm that no parcel exists to permit another attempt after at least one minute.

The Ameex page includes all store orders, live delivery badges for linked parcels, delivery-state filters, single tracking, bulk tracking, bulk parcel information, city coverage and the full status catalog. The supplied endpoints operate on known parcel codes; this does not import unrelated orders created directly in the carrier account. Bulk requests accept up to 100 codes, separated by commas or new lines. Tracking is fetched on demand with a 30-second cache and shown as a readable progress timeline. Customer order lookup and account detail pages resolve the exact saved parcel code; manually entered legacy codes must match the Ameex order number. Delivery status is updated for display without writing order status, reserving stock, or issuing refunds. When Ameex is unavailable, a last-known update is clearly marked stale. The newest chronological carrier event determines progress, even if an earlier event said delivered. Carrier settlement and return events are never treated as customer refunds. Cancelling a store order does not cancel a parcel in Ameex.

**Sync live with Ameex** lists every parcel in the account through `Delivery/Parcels/Json` (the same filters the Ameex dashboard sends, `all_data=1`, paged until Ameex stops returning rows) and refreshes the codes this store already knows through `Delivery/Parcels/MassInfo`, which every key supports. Newly discovered codes are saved so later syncs keep tracking them. Ameex's own answer is shown when the list cannot be read — a sandbox/test key, an expired key or an outage reports why instead of showing an empty table.

## Ameex API endpoints

Checked against the published Ameex customer API documentation and the live API:

| Endpoint | Method | Used by the store | Live check |
| --- | --- | --- | --- |
| `Delivery/Cities` | GET | Matching checkout cities, verifying credentials | OK |
| `Delivery/Parcels/Action/Type/Add` | POST | Creating a parcel when an order is accepted | OK |
| `Delivery/Parcels/Statuts` | GET | Status catalogue on the Ameex page | OK |
| `Delivery/Parcels/Tracking?ParcelCode=` | GET | Single parcel tracking (`Parcels/Tracking/ParcelCode/{code}` is accepted as well) | OK |
| `Delivery/Parcels/MassTracking` | POST `codes=` | Bulk tracking | OK |
| `Delivery/Parcels/MassInfo` | POST `codes=` | Parcel details, reconciliation, sync of known codes | OK |
| `Delivery/Parcels/Json` | POST | Listing every parcel on **Sync live with Ameex** | OK — production keys; answers in the old DataTables shape (`aaData`, `iTotalRecords`) with or without a `login` wrapper; sandbox keys refuse it |
| `Delivery/Parcels/Info`, `Parcels/Action/Type/Edit`, `…/Delete`, `…/Relaunch`, `…/RelaunchNew` | — | Not used by the store | Blocked in the sandbox |

Sandbox keys only allow `Cities`, `Parcels/Statuts`, `Parcels/Tracking`, `Parcels/MassTracking`, `Parcels/MassInfo` and `Parcels/Action/Type/Add`, so listing every parcel requires the production API key saved under **Admin → Ameex**. The production list answers in the legacy DataTables form `{"draw":0,"iTotalRecords":N,"iTotalDisplayRecords":"N","aaData":[…]}`, sometimes wrapped in `{"login":"success","api":{…}}` — both are accepted, and a body whose columns carry no parcel code is reported instead of imported as an empty list.

## Validation

```sh
node --test tests/ameex.test.cjs
npx tsc --noEmit --incremental false
```

Tests use a temporary SQLite database and mocked network calls. They cover field mapping, COD amounts, city resolution, stock changes, concurrent submissions, failures, uncertain responses, reconciliation, stale or mismatched parcel codes and credential masking. Ameex's live sandbox was separately checked for cities, statuses, creation, tracking, bulk tracking and bulk information.
