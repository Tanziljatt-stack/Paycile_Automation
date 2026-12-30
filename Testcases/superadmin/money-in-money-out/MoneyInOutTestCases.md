# Super Admin — Payouts: Money In / Money Out Test Cases

> **Run status (2026-12-30):** ⏳ Not yet run on dev: the saved sign-in had expired. All 10 tests behave as expected against the portal's real page code running locally with mocked data. The tests marked "live" below still need their first run on dev.

## Test Suite Information
- **Module:** Payouts › Money In / Money Out (`/payouts/money-in-out`)
- **Test File:** `tests/superadmin/money-in-money-out/moneyinout.spec.ts`
- **Page Object:** `Pages/superadmin/money-in-money-out/MoneyInOutPage.ts` (extends `Pages/superadmin/PayoutsPage.ts`)
- **Locators:** `locators/superadmin/money-in-money-out/MoneyInOutLocators.ts` (shared: `locators/superadmin/PayoutsLocators.ts`)
- **Total Test Cases:** 10 (PSMI001–PSMI010)
- **Organization:** Nauman Umer Property
- **Permissions:** Payouts.View
- **Written:** 2026-12-30

## Test Data and Write Policy
- The page is read-only.
- **Live tests** (PSMI001 and PSMI002) only read the real API. The rest use mocked data.
- **API:**
  - GET `/payouts/money-in-out` (the page has no writes)

## Feature Overview
- Labelled "Prototype view. Bank statement matching is on the roadmap."
- Received, Paid out and Net for the last N days.
- Money In: payments received and the invoices they were applied to; invoices still owing.
- Money Out: payments issued and the bills they paid; bills not yet paid.

## Test Cases
| Status | ID | Title | Suite | Expected |
| --- | --- | --- | --- | --- |
| ✅ Automated | PSMI001 (live) | Verify that Money In / Money Out opens from the Payouts menu with its title, breadcrumb, totals and four tables | smoke | Title, breadcrumb, 3 currency totals, 4 tables with their columns |
| ✅ Automated | PSMI002 (live) | Verify that the totals and row counts match the API, and Net = Received - Paid out | sanity | Totals and row counts match the API; Net = Received - Paid out |
| ✅ Automated | PSMI003 | Verify the period heading and the three totals | regression | "Last 30 days", period dates, totals |
| ✅ Automated | PSMI004 | Verify Money In: full, split and unmatched payments | sanity | Amounts per invoice only when they differ from the payment; "Not matched to an invoice" |
| ✅ Automated | PSMI005 | Verify invoices still owing: overdue badge, partly paid line and total | regression | "Overdue", "Partly paid: $25.00 of $100.00", "Total still owing $135.00" |
| ✅ Automated | PSMI006 | Verify Money Out: check numbers, payment method and matched bills | sanity | "Paid by check 1042"; "Check via Deluxe" / "Sent via the payment service" |
| ✅ Automated | PSMI007 | Verify bills not yet paid: status, rejected payment, already-paid warning and total | regression | Status, "Payment rejected: ...", "Already paid on check #1001", "Total not yet paid $100.00" |
| ✅ Automated | PSMI008 | Verify the empty tables (no total rows) and the "Nothing to show yet." state | regression | 4 empty texts, no total rows; "Nothing to show yet." |
| ✅ Automated | PSMI009 | Verify that Refresh fetches again, shows the new figures and a negative net | regression | Second GET; new figures; "-$300.50" |
| ✅ Automated | PSMI010 | Verify the load-error toast: the API message, or the page's own text | regression | Toast; last figures stay on screen |
