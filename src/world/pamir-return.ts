export const PAMIR_RETURN = {
  raised: 'p_return_vane_raised',
  sent: 'p_return_report_sent',
} as const;

// The Summit already visited by an older slot is not locked again.
export const PAMIR_RETURN_LEGACY = ['p_peak', 'p_star'];
