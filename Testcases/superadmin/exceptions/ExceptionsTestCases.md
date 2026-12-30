# Super Admin — Payouts: Exceptions Test Cases

> **Run status (2026-12-30):** ⏳ Not yet run on dev: the saved sign-in had expired. All 11 tests behave as expected against the portal's real page code running locally with mocked data. The tests marked "live" below still need their first run on dev.

## Test Suite Information
- **Module:** Payouts › Exceptions (`/payouts/exceptions`)
- **Test File:** `tests/superadmin/exceptions/exceptions.spec.ts`
- **Page Object:** `Pages/superadmin/exceptions/ExceptionsPage.ts` (extends `Pages/superadmin/PayoutsPage.ts`)
- **Locators:** `locators/superadmin/exceptions/ExceptionsLocators.ts` (shared: `locators/superadmin/PayoutsLocators.ts`)
- **Total Test Cases:** 11 (PSEX001–PSEX011), of which 1 known gap (`test.fail`: PSEX011)
- **Organization:** Nauman Umer Property
- **Permissions:** Payouts.BillEnter or Payouts.BatchRelease (page); BatchRelease (Decide); BillEnter (Reopen, Cancel)
- **Written:** 2026-12-30

## Test Data and Write Policy
- Every write is mocked by `mockPayouts()`: `open()` refuses to run without it, and any POST / PUT / DELETE under `/payouts` is answered by the test. Payouts moves real money.
- **Live tests** (PSEX001 and PSEX002) only read the real API. The rest use mocked data.
- **API:**
  - GET `/payouts/batches?needsAttention=true`
  - GET `/payouts/bills?status=Exception`
  - POST `/payouts/batches/{id}/submission-resolution` `{resolution, railBatchReference, reason}`
  - POST `/payouts/bills/{id}/reopen` and `/cancel` `{reason}`

## Feature Overview
- Batches needing attention: failed, not confirmed as sent, or with failing status checks. Decide is offered only for "Sending not confirmed".
- Decide has three options: the payment rail received it (needs its reference), send it again, abandon it. **Sending again could pay twice.**
- Bills needing attention: reopen (approval starts again) or cancel.

## Test Cases
| Status | ID | Title | Suite | Expected |
| --- | --- | --- | --- | --- |
| ✅ Automated | PSEX001 (live) | Verify that Exceptions opens from the Payouts menu with its title, breadcrumb and both sections | smoke | Title, breadcrumb, both sections and their columns |
| ✅ Automated | PSEX002 (live) | Verify that the page asks only for problem batches and bills, and lists what the API returns | sanity | Requests carry `needsAttention=true` and `status=Exception`; statuses match the API |
| ✅ Automated | PSEX003 | Verify the batch rows, and that Decide is offered only when sending could not be confirmed | regression | Decide on "Sending not confirmed" only |
| ✅ Automated | PSEX004 | Verify the Decide dialog: three options with help, and the reference asked only for "received it" | regression | 3 options with help; "received it" preselected; reference hidden for the other two |
| ✅ Automated | PSEX005 | Verify that "received it" needs a reference and a reason, and posts both trimmed | sanity | Both messages; trimmed values posted; "Decision recorded."; list reloads |
| ✅ Automated | PSEX006 | Verify that "Send it again" and "Abandon it" post no reference, even one typed earlier | regression | `railBatchReference: null` for both |
| ✅ Automated | PSEX007 | Verify the bill rows with their payment failure reason | regression | "Payment rejected: Bad address"; Reopen and Cancel on each |
| ✅ Automated | PSEX008 | Verify that reopening a bill explains re-approval, needs a reason and posts it | sanity | Re-approval text; reason required; "Bill reopened. It must be approved again." |
| ✅ Automated | PSEX009 | Verify that cancelling a bill warns it cannot be undone, Close sends nothing, and the reason is posted | regression | Warning text; Close sends nothing; "Bill cancelled." |
| ✅ Automated | PSEX010 | Verify the empty sections, the load-error toast and a failed decision | regression | "No batches need attention.", "No bills need attention.", error toasts |
| 🐞 Known gap | PSEX011 | Verify that a reference of only spaces is refused | regression | Nothing is sent |

## Known Gaps
- **PSEX011:** The spaces are trimmed after validation, so the batch is confirmed as received with `railBatchReference: ""`. Whether the server refuses it has not been checked, because writes are mocked. When the form is fixed, remove `test.fail()`.
