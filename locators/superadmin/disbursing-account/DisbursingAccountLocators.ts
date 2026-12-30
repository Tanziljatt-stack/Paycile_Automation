// Locators for /payouts/disbursing-account (sidebar: Payouts > Disbursing Account).
export class DisbursingAccountLocators {
  static readonly pageUrl = '/payouts/disbursing-account';
  static readonly sidebarLinkText = 'Disbursing Account';
  static readonly root = 'app-disbursing-account';
  static readonly intro = 'Your own bank account that payouts are drawn on. The account number is stored encrypted and shown only as its last four digits.';
  static readonly noAccount = 'No disbursing account is in use yet. Batches cannot be released until one is verified.';
  static readonly awaiting = 'Awaiting verification by another user';
  static readonly card = '.card';
  static readonly manageButton = /^\s*(Set Up|Change) Account\s*$/;

  static readonly fields = {
    payerName: '#accountPayerName', addressLine1: '#accountAddress1', addressLine2: '#accountAddress2', city: '#accountCity',
    state: '#accountState', postalCode: '#accountPostalCode', phone: '#accountPhone', bankName: '#accountBankName',
    routingNumber: '#accountRouting', accountNumber: '#accountNumber', signatureUrl: '#accountSignature', startingCheckNumber: '#accountStartingCheck',
  };
  static readonly requiredErrors = ['Name is required.', 'Address line 1 is required.', 'City is required.', 'Required.', 'ZIP code is required.',
    'Bank name is required.', 'Enter the nine-digit routing number.', 'Enter 4 to 17 digits.', 'Enter a web address starting with https://.'];
  static readonly routingError = 'Enter the nine-digit routing number.';
  static readonly accountError = 'Enter 4 to 17 digits.';
  static readonly signatureError = 'Enter a web address starting with https://.';
  static readonly staysText = 'The account in use stays in use until a different person verifies these details.';
  static readonly note = '#accountDecisionNote';
  static readonly noteError = 'A note is required when rejecting.';

  static readonly toasts = {
    entered: 'Account entered. Someone else must verify it before it is used.', verified: 'Account verified. It is now in use.',
    rejected: 'Account rejected.', loadFailed: 'Failed to load the disbursing account.', updateFailed: 'The disbursing account could not be updated.',
  };
}
