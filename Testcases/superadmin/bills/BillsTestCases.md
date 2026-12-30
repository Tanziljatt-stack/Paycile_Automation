# Super Admin — Payouts: Bills Test Cases

> **Run status (2026-12-30):** ⏳ Not yet run on dev: the saved sign-in had expired. All 17 tests behave as expected against the portal's real page code running locally with mocked data. The tests marked "live" below still need their first run on dev.

## Test Suite Information
- **Module:** Payouts › Bills (`/payouts/bills`)
- **Test File:** `tests/superadmin/bills/bills.spec.ts`
- **Page Object:** `Pages/superadmin/bills/BillsPage.ts` (extends `Pages/superadmin/PayoutsPage.ts`)
- **Locators:** `locators/superadmin/bills/BillsLocators.ts` (shared: `locators/superadmin/PayoutsLocators.ts`)
- **Total Test Cases:** 17 (PSBL001–PSBL017), of which 1 known gap (`test.fail`: PSBL017)
- **Organization:** Nauman Umer Property
- **Permissions:** Payouts.View (page), Payouts.BillEnter (Enter Bill, Upload CSV, Cancel)
- **Written:** 2026-12-30

## Test Data and Write Policy
- Every write is mocked by `mockPayouts()`: `open()` refuses to run without it, and any POST / PUT / DELETE under `/payouts` is answered by the test. Payouts moves real money.
- **Live tests** (PSBL001 and PSBL002) only read the real API. The rest use mocked data.
- **API:**
  - GET `/payouts/bills?status=&payeePublicId=`
  - GET `/payouts/payees` (filter and form)
  - POST `/payouts/bills`
  - POST `/payouts/bills/import` (multipart)
  - POST `/payouts/bills/{id}/cancel` `{reason}`

## Feature Overview
- Lists what the organization owes: payee, invoice, amount, dates, status.
- Statuses: Awaiting approval, Approved, Rejected, In a batch, Paid, Needs attention, Cancelled.
- A bill that looks like an earlier one is flagged "Possible duplicate", with an "Already paid" line when that one was paid. The flag is hidden once cleared, and on rejected or cancelled bills.
- Enter Bill offers every payee except inactive ones.
- A CSV upload is all or nothing, up to 500 bills.
- Cancel is offered for Awaiting approval, Approved and Needs attention.

## Test Cases
| Status | ID | Title | Suite | Expected |
| --- | --- | --- | --- | --- |
| ✅ Automated | PSBL001 (live) | Verify that Bills opens from the Payouts menu with its title, breadcrumb, intro, filters and table | smoke | Title, breadcrumb, intro, Upload CSV, Enter Bill, 8 status options, 7 columns |
| ✅ Automated | PSBL002 (live) | Verify that the list shows every bill the API returns, in the same order | sanity | One row per bill from the API: invoice, amount, status |
| ✅ Automated | PSBL003 | Verify each status label and badge, and that only open bills can be cancelled | regression | 7 labels and badge colours; Cancel on 3 statuses only |
| ✅ Automated | PSBL004 | Verify a bill's row: payee, who entered it, description, amount, dates and rejection reason | regression | Every cell of two mocked bills, including a blank due date and "Wrong amount" |
| ✅ Automated | PSBL005 | Verify when a bill is flagged as a possible duplicate, and the "Already paid" line | regression | Flag on Near and Exact only while open; "Already paid on check #1042 on ..." |
| ✅ Automated | PSBL006 | Verify that the Payee and Status filters reload the list with the matching query | sanity | Query holds only the chosen filters |
| ✅ Automated | PSBL007 | Verify the empty list and the load-error toasts for bills and payees | regression | "No bills found."; the API's message or the fallback texts |
| ✅ Automated | PSBL008 | Verify that Enter Bill validates payee, invoice number, amount and invoice date | sanity | 4 required messages; amounts 0, -5 and blank refused; nothing sent |
| ✅ Automated | PSBL009 | Verify that a valid bill is posted with trimmed values and nulls for blank optional fields | sanity | POST with trimmed values, number amount, nulls for blanks; toast; form empty next time |
| ✅ Automated | PSBL010 | Verify the warning toast when the entered bill is flagged as a possible duplicate | regression | Warning toast with the duplicate reason |
| ✅ Automated | PSBL011 | Verify that a failed Enter Bill keeps the form open and shows the error | regression | Form stays open with its values; error toast |
| ✅ Automated | PSBL012 | Verify that Upload stays disabled until a file is chosen, and the dialog explains the columns | regression | Upload disabled, then enabled; Close sends nothing |
| ✅ Automated | PSBL013 | Verify a successful upload: summary, per-row results and the list reload | sanity | "2 bills entered, 1 flagged as a possible duplicate."; result per row; list reloads |
| ✅ Automated | PSBL014 | Verify that a file with bad rows enters nothing, says why, and clears when another file is chosen | regression | "Nothing was entered. 1 row needs fixing; ..."; no reload; result clears on a new file |
| ✅ Automated | PSBL015 | Verify the error toast when the upload itself fails | regression | The API's message, else "Failed to upload the file." |
| ✅ Automated | PSBL016 | Verify that cancelling a bill needs a reason, "Keep Bill" sends nothing, and the reason is posted | sanity | Reason required; Keep Bill sends nothing; trimmed reason posted; "Bill cancelled." |
| 🐞 Known gap | PSBL017 | Verify that a cancel reason of only spaces is refused | regression | Nothing is sent |

## Known Gaps
- **PSBL017:** The spaces are trimmed after validation, so the cancel is sent with `reason: ""`. Whether the server refuses it has not been checked, because writes are mocked. When the form is fixed, remove `test.fail()`.
