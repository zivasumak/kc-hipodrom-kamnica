import type { AuthError, User } from '@supabase/supabase-js';
import { rateLimitMessage, recoveryError } from '../logic/auth';
import type { Role } from '../types/demo';
import { supabase } from './supabase';

export type Profile = { id: string; name: string; email: string; role: Role };

// Generirani tip vloge je string. Sprejmemo samo vrednosti iz omejitve CHECK.
function uiRole(value: string): Role | null {
  switch (value) {
    case 'clan':
    case 'konjar':
      return value;
    case 'trener_instruktor':
      return 'trener';
    case 'vodja_lastnik':
      return 'vodja';
    default:
      return null;
  }
}

export async function loadProfile(user: Pick<User, 'id' | 'email'>, signal: AbortSignal) {
  const { data, error } = await supabase
    .from('uporabniki')
    .select('id, ime, vloga')
    .eq('id', user.id)
    .abortSignal(signal)
    .maybeSingle();

  if (error) throw error;
  if (!data || data.id !== user.id) {
    return { profile: null, error: 'Profil manjka. Obrni se na vodjo kluba.' };
  }
  const role = uiRole(data.vloga);
  if (!role || !user.email) {
    return { profile: null, error: 'Profil ni veljaven. Obrni se na vodjo kluba.' };
  }
  return {
    profile: { id: data.id, name: data.ime.trim(), email: user.email, role },
    error: null,
  };
}

function authMessage(error: AuthError) {
  switch (error.code) {
    case 'invalid_credentials':
      return 'E-poštni naslov ali geslo ni pravilno.';
    case 'email_not_confirmed':
      return 'Pred prijavo potrdi e-poštni naslov prek povezave v sporočilu.';
    case 'email_address_invalid':
      return 'Preveri e-poštni naslov.';
    case 'weak_password':
      return 'Izberi močnejše geslo z velikimi in malimi črkami, številkami in posebnimi znaki.';
    case 'user_already_exists':
    case 'email_exists':
      return 'Račun s tem naslovom že obstaja. Poskusi se prijaviti.';
    case 'over_email_send_rate_limit':
    case 'over_request_rate_limit':
      return rateLimitMessage;
    default:
      return 'Zahteva ni uspela. Preveri povezavo in poskusi znova.';
  }
}

export async function authenticate(email: string, password: string, fullName?: string) {
  const { data, error } =
    fullName === undefined
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password, options: { data: { full_name: fullName } } });

  if (error) return { error: authMessage(error) };
  if (!data.session && fullName === undefined) return { error: 'Prijava ni uspela. Poskusi znova.' };
  return { confirmEmail: !data.session };
}

export async function requestPasswordReset(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: 'https://zivasumak.github.io/kc-hipodrom-kamnica/ponastavitev-gesla.html',
  });
  return recoveryError(error);
}

export async function signOut() {
  const { error } = await supabase.auth.signOut({ scope: 'local' });
  if (error) throw error;
}
