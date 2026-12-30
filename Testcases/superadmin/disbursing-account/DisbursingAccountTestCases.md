# Super Admin — Payouts: Disbursing Account Test Cases

> **Run status (2026-12-30):** ⏳ Not yet run on dev: the saved sign-in had expired. All 13 tests behave as expected against the portal's real page code running locally with mocked data. The tests marked "live" below still need their first run on dev.

## Test Suite Information
- **Module:** Payouts › Disbursing Account (`/payouts/disbursing-account`)
- **Test File:** `tests/superadmin/disbursing-account/disbursingaccount.spec.ts`
- **Page Object:** `Pages/superadmin/disbursing-account/DisbursingAccountPage.ts` (extends `Pages/superadmin/PayoutsPage.ts`)
- **Locators:** `locators/superadmin/disbursing-account/DisbursingAccountLocators.ts` (shared: `locators/superadmin/PayoutsLocators.ts`)
- **Total Test Cases:** 13 (PSDA001–PSDA013), of which 1 known gap (`test.fail`: PSDA013)
- **Organization:** Nauman Umer Property
- **Permissions:** Payouts.View (page), Payouts.AccountManage (Set Up / Change), Payouts.AccountVerify (Verify, Reject)
- **Written:** 2026-12-30

## Test Data and Write Policy
- Every write is mocked by `mockPayouts()`: `open()` refuses to run without it, and any POST / PUT / DELETE under `/payouts` is answered by the test. Payouts moves real money.
- **Live tests** (PSDA001 and PSDA002) only read the real API. The rest use mocked data.
- **API:**
  - GET `/payouts/disbursing-account` `{active, pending, canCurrentUserVerify}`
  - POST `/payouts/disbursing-account`
  - POST `/payouts/disbursing-account/verification` `{approve, note}`

## Feature Overview
- The bank account checks are drawn on. Only the last four digits of the account number are shown.
- A new or changed account is "Not in use" until a different person verifies it; the current one stays in use meanwhile, and no other change can be entered.
- Formats: routing number 9 digits, account number 4 to 17 digits, signature address starting https://.

## Test Cases
| Status | ID | Title | Suite | Expected |
| --- | --- | --- | --- | --- |
| ✅ Automated | PSDA001 (live) | Verify that Disbursing Account opens from the Payouts menu with its title, breadcrumb and intro | smoke | Title, breadcrumb, intro, Set Up / Change Account |
| ✅ Automated | PSDA002 (live) | Verify that the page matches the API and never receives or shows a full account number | sanity | Button and cards match the API; no full account number in the reply or on screen |
| ✅ Automated | PSDA003 | Verify every detail of the account in use | regression | All 8 details of the account in use, "Verified" badge |
| ✅ Automated | PSDA004 | Verify the page before any account is set up | regression | "No disbursing account is in use yet. ..."; Set Up form without the "stays in use" text |
| ✅ Automated | PSDA005 | Verify that a pending account is "Not in use", blocks another change, and offers Verify only to someone else | regression | "Not in use"; Change disabled; Verify / Reject only when allowed |
| ✅ Automated | PSDA006 | Verify that every field except address line 2, phone and starting check number is required | sanity | 9 required messages; nothing sent |
| ✅ Automated | PSDA007 | Verify the routing number, account number and signature address formats | regression | 3 bad values per field, each with its message; nothing sent |
| ✅ Automated | PSDA008 | Verify that setting up an account posts trimmed values and shows it awaiting verification | sanity | POST with trimmed values and nulls; toast; pending card appears |
| ✅ Automated | PSDA009 | Verify that Change Account is prefilled except for the account number, which must be retyped | regression | Everything prefilled but the account number, which is required again |
| ✅ Automated | PSDA010 | Verify that verifying names the bank details, posts the approval and puts the account in use | sanity | Bank, routing and masked account named; `{approve: true, note: null}`; account now in use |
| ✅ Automated | PSDA011 | Verify that rejecting needs a note and leaves the account in use unchanged | regression | Note required; "Account rejected."; account in use unchanged |
| ✅ Automated | PSDA012 | Verify the toasts for a failed load and a failed save, and that Cancel clears the typed values | regression | Error toasts; values kept after a failure; account number cleared after Cancel |
| 🐞 Known gap | PSDA013 | Verify that a rejection note of only spaces is refused | regression | Nothing is sent |

## Known Gaps
- **PSDA013:** The spaces are trimmed after validation, so the rejection is sent with `note: null`. Whether the server refuses it has not been checked, because writes are mocked. When the form is fixed, remove `test.fail()`.
