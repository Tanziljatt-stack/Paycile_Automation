// Locators for /payouts/payees (sidebar: Payouts > Payees).
export class PayeesLocators {
  static readonly pageUrl = '/payouts/payees';
  static readonly sidebarLinkText = 'Payees';
  static readonly root = 'app-payees';
  static readonly intro = "The vendors you pay. A new payee, or a change to a payee's name or address, must be verified by a different person before the payee can be paid.";

  static readonly search = '#payeeSearch';
  static readonly status = '#payeeStatus';
  static readonly statusOptions = ['All', 'Pending verification', 'Active', 'On hold', 'Inactive'];
  static readonly statuses: Record<string, { text: string; badge: string }> = {
    PendingVerification: { text: 'Pending verification', badge: 'bg-warning' },
    Active: { text: 'Active', badge: 'bg-success' },
    OnHold: { text: 'On hold', badge: 'bg-warning' },
    Inactive: { text: 'Inactive', badge: 'bg-secondary' },
  };
  static readonly headers = ['Payee', 'Mailing address', 'Status', 'Actions'];
  static readonly empty = 'No payees found.';
  static readonly awaiting = 'Awaiting verification by another user';

  static readonly fields = {
    name: '#payeeName', addressLine1: '#payeeAddress1', addressLine2: '#payeeAddress2',
    city: '#payeeCity', state: '#payeeState', postalCode: '#payeePostalCode',
  };
  static readonly maxLengths: Record<keyof typeof PayeesLocators.fields, string> = {
    name: '200', addressLine1: '200', addressLine2: '200', city: '100', state: '50', postalCode: '20',
  };
  static readonly requiredErrors = ['Name is required.', 'Address line 1 is required.', 'City is required.', 'State is required.', 'ZIP code is required.'];
  static readonly holdNote = 'The payee goes on hold, and cannot be paid, until a different person verifies the change.';
  static readonly note = '#decisionNote';
  static readonly noteError = 'A note is required when rejecting.';

  static readonly toasts = {
    added: 'Payee added. Someone else must verify it before it can be paid.',
    changed: 'Change requested. The payee is on hold until someone else verifies it.',
    verified: 'Payee verified.', rejected: 'Rejected.',
    loadFailed: 'Failed to load payees.', saveFailed: 'Failed to save the payee.', decisionFailed: 'Failed to record the decision.',
  };
}
