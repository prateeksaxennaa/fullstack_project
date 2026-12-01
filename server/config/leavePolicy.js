// Demo academic leave policy values (annual allowance in calendar days).
// Note: These are sample values for academic demonstration, not legally compliant rules.
const DEMO_LEAVE_ALLOWANCE = {
  'Casual Leave': 12,
  'Sick Leave': 6,
  'Paid Leave': 12,
  'Unpaid Leave': null, // Unlimited / no fixed limit
};

const ALLOWED_LEAVE_TYPES = Object.keys(DEMO_LEAVE_ALLOWANCE);

module.exports = {
  DEMO_LEAVE_ALLOWANCE,
  ALLOWED_LEAVE_TYPES,
};
