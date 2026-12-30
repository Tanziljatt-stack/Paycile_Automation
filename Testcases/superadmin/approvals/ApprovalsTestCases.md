# Super Admin — Payouts: Approvals Test Cases

> **Run status (2026-12-30):** ⏳ Not yet run on dev: the saved sign-in had expired. All 11 tests behave as expected against the portal's real page code running locally with mocked data. The tests marked "live" below still need their first run on dev.

## Test Suite Information
- **Module:** Payouts › Approvals (`/payouts/approvals`)
- **Test File:** `tests/superadmin/approvals/approvals.spec.ts`
- **Page Object:** `Pages/superadmin/approvals/ApprovalsPage.ts` (extends `Pages/superadmin/PayoutsPage.ts`)
- **Locators:** `locators/superadmin/approvals/ApprovalsLocators.ts` (shared: `locators/superadmin/PayoutsLocators.ts`)
- **Total Test Cases:** 11 (PSAP001–PSAP011), of which 1 known gap (`test.fail`: PSAP011)
- **Organization:** Nauman Umer Property
- **Permissions:** Payouts.BillApprove
- **Written:** 2026-12-30

## Test Data and Write Policy
- Every write is mocked by `mockPayouts()`: `open()` refuses to run without it, and any POST / PUT / DELETE under `/payouts` is answered by the test. Payouts moves real money.
- **Live tests** (PSAP001 and PSAP002) only read the real API. The rest use mocked data.
- **API:**
  - GET `/payouts/bills?status=PendingApproval` and `?status=Approved`
  - GET `/payouts/bills/{id}/approvals` for each listed bill
  - POST `/payouts/bills/{id}/approvals` `{approve, note}`
  - POST `/payouts/bills/{id}/duplicate-approval` `{reason}`

## Feature Overview
- Lists bills awaiting approval, plus approved ones still flagged as possible duplicates.
- A user cannot approve a bill they entered or one for a payee they created; the row then shows the reason in place of Approve. Reject stays available.
- Bills above the dual-approval amount need two different approvers ("1 of 2").
- Clear Duplicate Flag appears only when the API allows this user to clear it.

## Test Cases
| Status | ID | Title | Suite | Expected |
| --- | --- | --- | --- | --- |
| ✅ Automated | PSAP001 (live) | Verify that Approvals opens from the Payouts menu with its title, breadcrumb, intro and table | smoke | Title, breadcrumb, intro, 6 columns |
| ✅ Automated | PSAP002 (live) | Verify that the list holds every pending bill plus the approved ones still flagged | sanity | Pending bills, then approved ones still flagged, in API order |
| ✅ Automated | PSAP003 | Verify the rows: who entered the bill, approval progress, decision history and allowed actions | sanity | "1 of 2", decision history, reason in place of Approve, Clear Duplicate Flag; unflagged and cleared bills left out |
| ✅ Automated | PSAP004 | Verify how rejected and duplicate-flag decisions read in the history, and the "Already paid" line | regression | "Duplicate flag cleared by ...", "Rejected by ...: No PO", "Already paid on check #1042" |
| ✅ Automated | PSAP005 | Verify that approving needs no note, posts the approval and reloads the list | sanity | Note optional; `{approve: true, note: null}`; "Approval recorded."; list reloads |
| ✅ Automated | PSAP006 | Verify that rejecting explains the bill is closed, requires a reason and posts it | sanity | "A rejected bill is closed. ..."; reason required; "Bill rejected." |
| ✅ Automated | PSAP007 | Verify that clearing a duplicate flag requires a reason and posts it to its own endpoint | regression | Reason required; `{reason}` to `/duplicate-approval`; "Duplicate flag cleared." |
| ✅ Automated | PSAP008 | Verify that Cancel sends nothing and the note is empty when the dialog is reopened | regression | Nothing sent; note empty when reopened |
| ✅ Automated | PSAP009 | Verify that a failed decision keeps the dialog open and shows the error | regression | Dialog stays open; error toast |
| ✅ Automated | PSAP010 | Verify the empty list, and the toast when the bills or one bill's approvals fail to load | regression | "No bills are waiting for a decision."; "Failed to load bills awaiting a decision." |
| 🐞 Known gap | PSAP011 | Verify that a rejection reason of only spaces is refused | regression | Nothing is sent |

## Known Gaps
- **PSAP011:** The spaces are trimmed after validation, so the rejection is sent with `note: null`. Whether the server refuses it has not been checked, because writes are mocked. When the form is fixed, remove `test.fail()`.
