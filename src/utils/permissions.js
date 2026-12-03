// Role and card-action authorization helpers (UI-level mirror; enforced in Supabase RLS & RPCs)

export const ROLES = {
  CUSTOMER: 'customer',
  ADMIN: 'admin',
};

export function isAdmin(profile) {
  return profile?.role === ROLES.ADMIN && profile?.account_status === 'Active';
}

export function isCustomer(profile) {
  return profile?.role === ROLES.CUSTOMER;
}

export function getCustomerCardActionPermissions(card) {
  if (!card) {
    return { canActivate: false, canBlock: false, canReactivate: false, reason: 'Card not found.' };
  }
  if (card.card_status === 'Expired') {
    return {
      canActivate: false,
      canBlock: false,
      canReactivate: false,
      reason: 'Expired cards cannot be modified.',
    };
  }
  if (card.card_status === 'Pending Activation') {
    return {
      canActivate: true,
      canBlock: true,
      canReactivate: false,
      reason: 'Card is awaiting initial activation.',
    };
  }
  if (card.card_status === 'Active') {
    return {
      canActivate: false,
      canBlock: true,
      canReactivate: false,
      reason: '',
    };
  }
  if (card.card_status === 'Blocked') {
    if (card.blocked_by_admin) {
      return {
        canActivate: false,
        canBlock: false,
        canReactivate: false,
        reason: 'Blocked by an administrator. Contact support for reactivation.',
      };
    }
    return {
      canActivate: false,
      canBlock: false,
      canReactivate: true,
      reason: '',
    };
  }
  return { canActivate: false, canBlock: false, canReactivate: false, reason: '' };
}
