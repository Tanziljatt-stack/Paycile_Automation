# Super Admin — Payouts: Payees Test Cases

> **Run status (2026-12-30):** ⏳ Not yet run on dev: the saved sign-in had expired. All 15 tests behave as expected against the portal's real page code running locally with mocked data. The tests marked "live" below still need their first run on dev.

## Test Suite Information
- **Module:** Payouts › Payees (`/payouts/payees`)
- **Test File:** `tests/superadmin/payees/payees.spec.ts`
- **Page Object:** `Pages/superadmin/payees/PayeesPage.ts` (extends `Pages/superadmin/PayoutsPage.ts`)
- **Locators:** `locators/superadmin/payees/PayeesLocators.ts` (shared: `locators/superadmin/PayoutsLocators.ts`)
- **Total Test Cases:** 15 (PSPY001–PSPY015), of which 2 known gaps (`test.fail`: PSPY010, PSPY014)
- **Organization:** Nauman Umer Property
- **Permissions:** Payouts.View (page), Payouts.PayeeManage (Add, Change), Payouts.PayeeVerify (Verify, Reject)
- **Written:** 2026-12-30

## Test Data and Write Policy
- Every write is mocked by `mockPayouts()`: `open()` refuses to run without it, and any POST / PUT / DELETE under `/payouts` is answered by the test. Payouts moves real money.
- **Live tests** (PSPY001 and PSPY002) only read the real API. The rest use mocked data.
- **API:**
  - GET `/payouts/payees?status=&search=`
  - POST `/payouts/payees`
  - POST `/payouts/payees/{id}/changes`
  - POST `/payouts/payees/{id}/verification` `{approve, note}`

## Feature Overview
- Lists the vendors the organization pays: name, who added it, mailing address, status and actions.
- Statuses: Pending verification, Active, On hold, Inactive.
- A new payee, or a change to an active one, must be verified by a different person. A change puts the payee on hold and shows the proposed details in the row.
- Change is offered on Active payees only. Verify / Reject appear only when the API says this user may verify; others see "Awaiting verification by another user".
- Search runs on Enter or the Search button; the Status filter reloads at once.

## Test Cases
| Status | ID | Title | Suite | Expected |
| --- | --- | --- | --- | --- |
| ✅ Automated | PSPY001 (live) | Verify that Payees opens from the Payouts menu with its title, breadcrumb, intro, filters and table | smoke | Title, Home > Payouts > Payees, intro, Add Payee, search box, 5 status options, 4 columns |
| ✅ Automated | PSPY002 (live) | Verify that the list shows every payee the API returns, in the same order | sanity | One row per payee from the API, same order, matching status label (or "No payees found.") |
| ✅ Automated | PSPY003 | Verify each status badge, "Added by", the address and the actions offered per status | regression | 5 mocked payees: badge colour, "Added by" (or "User <id>"), address with and without line 2, proposed change, right actions |
| ✅ Automated | PSPY004 | Verify that search sends the trimmed name on Enter and on the Search button, and nothing when blank | sanity | `search=acme` for "  acme "; no `search` when blank |
| ✅ Automated | PSPY005 | Verify that choosing a status reloads the list at once and keeps the search text | sanity | `status=OnHold&search=delta`; "All" drops the status |
| ✅ Automated | PSPY006 | Verify the empty list and the load-error toast (API message, or the page's own text) | regression | "No payees found."; the API's message, else "Failed to load payees." |
| ✅ Automated | PSPY007 | Verify that Add Payee requires everything except Address line 2, and sends nothing while invalid | sanity | 5 required messages; Address line 2 optional; maxlengths 200/200/200/100/50/20; nothing sent |
| ✅ Automated | PSPY008 | Verify that a valid payee is posted, the modal closes, the toast shows and the list reloads | sanity | POST with `addressLine2: null`; modal closes; toast; new payee awaits verification |
| ✅ Automated | PSPY009 | Verify that a failed save keeps the form open with its values, and buttons are disabled while saving | regression | "Saving...", both buttons disabled; error toast; values kept |
| 🐞 Known gap | PSPY010 | Verify that a payee name of only spaces is rejected | regression | Nothing is sent |
| ✅ Automated | PSPY011 | Verify that Change is prefilled, warns about the hold, and posts a change request | regression | Prefilled; hold warning; POST to `/changes`; toast |
| ✅ Automated | PSPY012 | Verify that verifying a new payee shows its details, allows a blank note and posts the approval | sanity | Details shown; note optional; `{approve: true, note: null}`; "Payee verified." |
| ✅ Automated | PSPY013 | Verify that rejecting a pending change shows the proposed details and requires a note | regression | Proposed details shown; note required; trimmed note posted; "Rejected." |
| 🐞 Known gap | PSPY014 | Verify that a rejection note of only spaces is refused | regression | Nothing is sent |
| ✅ Automated | PSPY015 | Verify that Cancel and the close icon discard the form, and a failed decision keeps the dialog open | regression | Nothing sent on Cancel / X; form is empty next time; failed decision keeps the dialog |

## Known Gaps
- **PSPY010:** "required" accepts spaces, and the name is posted untrimmed (`"   "`). Whether the server refuses it has not been checked, because writes are mocked. When the form is fixed, remove `test.fail()`.
- **PSPY014:** The spaces are trimmed after validation, so the rejection is sent with `note: null`. Whether the server refuses it has not been checked, because writes are mocked. When the form is fixed, remove `test.fail()`.
