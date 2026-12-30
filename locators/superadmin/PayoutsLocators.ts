// Shared by the seven pages of the sidebar's "Payouts" section (/payouts/*). Added 2026-12-30.
export class PayoutsLocators {
  static readonly sectionTitle = 'Payouts';

  static readonly pageTitle = 'app-breadcrumb h4.page-title';
  static readonly breadcrumbNav = 'nav[aria-label="breadcrumb"]';
  // The page-level spinner; the small ones inside buttons are not in a .py-5 wrapper.
  static readonly loading = '.py-5 app-spinner';
  static readonly modal = '.modal.show';
  static readonly toast = 'app-toasts ngb-toast';
  static readonly fieldError = '.invalid-feedback';
  static readonly alreadyPaid = '[data-flag="already-paid"]';
  static readonly paymentRejected = '[data-reason="payment"]';

  // Path after the gateway's /portal prefix; compared as "everything after /payouts".
  static readonly apiPattern = /\/api\/v1\/payouts(\/.*)$/;

  static readonly billStatus: Record<string, { text: string; badge: string }> = {
    PendingApproval: { text: 'Awaiting approval', badge: 'bg-warning' },
    Approved: { text: 'Approved', badge: 'bg-info' },
    Rejected: { text: 'Rejected', badge: 'bg-secondary' },
    Batched: { text: 'In a batch', badge: 'bg-info' },
    Paid: { text: 'Paid', badge: 'bg-success' },
    Exception: { text: 'Needs attention', badge: 'bg-danger' },
    Cancelled: { text: 'Cancelled', badge: 'bg-secondary' },
  };
  static readonly batchStatus: Record<string, { text: string; badge: string }> = {
    Draft: { text: 'Draft', badge: 'bg-warning' },
    Released: { text: 'Released', badge: 'bg-info' },
    Submitting: { text: 'Sending', badge: 'bg-info' },
    Submitted: { text: 'Sent', badge: 'bg-info' },
    SubmissionUnknown: { text: 'Sending not confirmed', badge: 'bg-danger' },
    Completed: { text: 'Completed', badge: 'bg-success' },
    Failed: { text: 'Failed', badge: 'bg-danger' },
    Cancelled: { text: 'Cancelled', badge: 'bg-secondary' },
  };
}
