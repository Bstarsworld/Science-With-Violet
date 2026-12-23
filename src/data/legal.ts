// Who runs Science with Violet, for the privacy policy and terms.
// COPPA asks for the operator's mailing address and phone number in the privacy policy.
// Address = the LLC's principal address on the Florida state record (a business mailbox, never a home). No phone: the user's rule. Empty ones stay hidden.
export const OPERATOR = {
  name: 'Intrepid Media Giant',
  legalName: 'Intrepid Media Giant, LLC',
  site: 'Science with Violet (sciencewithviolet.com)',
  city: 'Leesburg, Florida',
  email: 'info@intrepidmediagiant.com',
  address: '219 E North Blvd, Suite C #3030, Leesburg, FL 34748',
  phone: '',
};
export const EFFECTIVE = 'December 8, 2026';
export const RETAIN = { inactiveMonths: 12, reportDays: 90, requestDays: 30, backupDays: 14 };

// Family accounts: which version of the permission a parent agrees to. Raise it only when the privacy policy's
// family account section changes; every family is then asked again.
export const FAMILY_CONSENT = 1;
