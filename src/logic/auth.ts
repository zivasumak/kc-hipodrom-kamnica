import type { AuthError } from '@supabase/supabase-js';

export function emailError(email: string) {
  if (!email.trim()) return 'Vnesi e-poštni naslov.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return 'Preveri e-poštni naslov.';
}

export const rateLimitMessage = 'Preveč poskusov. Počakaj nekaj minut in poskusi znova.';

export function recoveryError(error: Pick<AuthError, 'code' | 'status'> | null) {
  if (!error) return;
  if (error.status === 429) return rateLimitMessage;
  switch (error.code) {
    case 'over_email_send_rate_limit':
    case 'over_request_rate_limit':
      return rateLimitMessage;
    case 'email_address_invalid':
      return 'Preveri e-poštni naslov.';
    case 'user_not_found':
    case 'user_banned':
    case 'email_not_confirmed':
    case 'email_address_not_authorized':
    case 'email_exists':
    case 'user_already_exists':
      return;
    default:
      return 'Zahteva ni uspela. Preveri povezavo in poskusi znova.';
  }
}
