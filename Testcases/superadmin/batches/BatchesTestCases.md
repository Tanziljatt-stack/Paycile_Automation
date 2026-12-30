# Super Admin — Payouts: Batches Test Cases

> **Run status (2026-12-30):** ⏳ Not yet run on dev: the saved sign-in had expired. All 15 tests behave as expected against the portal's real page code running locally with mocked data. The tests marked "live" below still need their first run on dev.

## Test Suite Information
- **Module:** Payouts › Batches (`/payouts/batches`)
- **Test File:** `tests/superadmin/batches/batches.spec.ts`
- **Page Object:** `Pages/superadmin/batches/BatchesPage.ts` (extends `Pages/superadmin/PayoutsPage.ts`)
- **Locators:** `locators/superadmin/batches/BatchesLocators.ts` (shared: `locators/superadmin/PayoutsLocators.ts`)
- **Total Test Cases:** 15 (PSBT001–PSBT015)
- **Organization:** Nauman Umer Property
- **Permissions:** Payouts.View (page), Payouts.BillEnter (Build, Cancel), Payouts.BatchRelease (Release)
- **Written:** 2026-12-30

## Test Data and Write Policy
- Every write is mocked by `mockPayouts()`: `open()` refuses to run without it, and any POST / PUT / DELETE under `/payouts` is answered by the test. Payouts moves real money.
- **Live tests** (PSBT001 and PSBT002) only read the real API. The rest use mocked data.
- **API:**
  - GET `/payouts/bills?status=Approved`
  - GET `/payouts/batches` and `/payouts/batches/{id}`
  - GET `/payouts/payments/{id}/timeline`
  - POST `/payouts/batches` `{billPublicIds}`
  - POST `/payouts/batches/{id}/release`
  - POST `/payouts/batches/{id}/cancel`

## Feature Overview
- Bills ready to pay: tick approved bills and Build Batch. Bills with a duplicate flag, or whose payee is on hold or unverified, are disabled with the reason.
- Batches: Draft, Released, Sending, Sent, Sending not confirmed, Completed, Failed, Cancelled, plus a "Needs attention" badge.
- View opens the payments. A draft can be released or cancelled there.
- **Release for Payment prints and mails checks and cannot be undone.** One click in the dialog sends it.
- History shows each payment's steps; the "Cashed" step is a roadmap placeholder.

## Test Cases
| Status | ID | Title | Suite | Expected |
| --- | --- | --- | --- | --- |
| ✅ Automated | PSBT001 (live) | Verify that Batches opens from the Payouts menu with its title, breadcrumb and both sections | smoke | Title, breadcrumb, both sections and their columns, Build Batch disabled |
| ✅ Automated | PSBT002 (live) | Verify that both tables match the API: approved bills and batches | sanity | Row counts, payees, amounts, payment counts and totals match the API |
| ✅ Automated | PSBT003 | Verify that bills that cannot be paid yet are disabled and say why | sanity | Three blocked bills disabled, each with its reason |
| ✅ Automated | PSBT004 | Verify the batch list: every status badge, "Needs attention", who built and who released it | regression | 8 labels and colours; "Needs attention"; built by / released by |
| ✅ Automated | PSBT005 | Verify the empty tables and the load-error toast | regression | "No approved bills are waiting to be paid.", "No batches yet.", error toast |
| ✅ Automated | PSBT006 | Verify that the selection shows a running count and total, and Build Batch needs a selection | regression | "2 selected, $150.25"; button disabled at 0 |
| ✅ Automated | PSBT007 | Verify that Build Batch posts the selected bills and opens the new draft for review | sanity | POST with the two ids; draft opens; toast; selection cleared |
| ✅ Automated | PSBT008 | Verify that a failed build keeps the selection and shows the error | regression | Selection kept; error toast |
| ✅ Automated | PSBT009 | Verify the details of a draft and of a sent batch | regression | "Assigned at release" vs check number; payment date; last error; no actions on a sent batch |
| ✅ Automated | PSBT010 | Verify that Release for Payment posts once, then the dialog shows the released batch | sanity | One POST; "Working..."; toast; dialog shows Released and the check number |
| ✅ Automated | PSBT011 | Verify that a user who may not release sees the reason and no Release button | regression | The API's reason, else "Releasing a batch needs the release permission."; no Release button |
| ✅ Automated | PSBT012 | Verify that Cancel Batch posts and closes the dialog, and a failure keeps it open | regression | Failure keeps the dialog; success closes it with a toast |
| ✅ Automated | PSBT013 | Verify the error toast when a batch's details cannot be loaded | regression | "Failed to load the batch."; no dialog |
| ✅ Automated | PSBT014 | Verify a payment's history steps, the roadmap step, and Hide history | regression | 5 steps with names, times and "Deluxe"; roadmap step; Hide history |
| ✅ Automated | PSBT015 | Verify the history of a rejected payment, and its load failure | regression | "Rejected by the payment service", "Replaced by check 1050", no roadmap step; load-failure text |
