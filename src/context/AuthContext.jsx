import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { sosyncSupabase, isSosyncSupabaseConfigured } from '../config/sosyncSupabaseClient';
import useStore from '../store';

const AuthContext = createContext();

export const OFFICER_ROLES = ['admin', 'dispatcher', 'responder', 'police', 'hospital'];

const isDev = Boolean(import.meta.env?.DEV);

function logDevAuthError(context, err) {
  if (isDev && err) {
    console.error(`[SOSync Auth] ${context}:`, {
      message: err.message,
      code: err.code,
      status: err.status,
      details: err.details,
      hint: err.hint,
    });
  }
}

export function AuthProvider({ children }) {
  const user = useStore(state => state.user);
  const isAuthenticated = useStore(state => state.isAuthenticated);
  const setAuthSession = useStore(state => state.setAuthSession);
  const clearAuthSession = useStore(state => state.clearAuthSession);

  const [authLoading, setAuthLoading] = useState(isSosyncSupabaseConfigured);
  const [authError, setAuthError] = useState('');

  const fetchSosyncUserProfile = useCallback(async (authUser) => {
    if (!sosyncSupabase || !authUser) return null;

    const { data: profile, error: profileErr } = await sosyncSupabase
      .from('sosync_users')
      .select('user_id, name, phone, email, role, approval_status, created_at')
      .eq('user_id', authUser.id)
      .maybeSingle();

    const { data: officerApp } = await sosyncSupabase
      .from('officers')
      .select('officer_id, badge_id, rank, requested_role, agency_id, status, approval_status')
      .eq('user_id', authUser.id)
      .maybeSingle();

    const resolvedRole = !profileErr && profile?.role ? profile.role : 'citizen';
    const resolvedName =
      profile?.name ||
      authUser.user_metadata?.full_name ||
      authUser.user_metadata?.name ||
      authUser.email?.split('@')[0] ||
      'SOSync User';

    return {
      id: authUser.id,
      email: profile?.email || authUser.email,
      name: resolvedName,
      phone: profile?.phone || authUser.user_metadata?.phone || '',
      role: resolvedRole,
      approvalStatus: profile?.approval_status || 'approved',
      officerProfile: officerApp || null,
      badgeId: officerApp?.badge_id || null,
      loginTime: new Date().toLocaleTimeString(),
    };
  }, []);

  const syncSession = useCallback(async (session) => {
    if (!session?.user) {
      clearAuthSession();
      return null;
    }
    const hydrated = await fetchSosyncUserProfile(session.user);
    setAuthSession(hydrated);
    return hydrated;
  }, [clearAuthSession, fetchSosyncUserProfile, setAuthSession]);

  useEffect(() => {
    if (!isSosyncSupabaseConfigured || !sosyncSupabase) {
      clearAuthSession();
      setAuthLoading(false);
      return undefined;
    }

    let mounted = true;

    sosyncSupabase.auth
      .getSession()
      .then(async ({ data, error }) => {
        if (!mounted) return;
        if (error) {
          setAuthError('Session expired or could not be restored. Please sign in again.');
          clearAuthSession();
        } else {
          await syncSession(data?.session || null);
        }
        if (mounted) setAuthLoading(false);
      })
      .catch(() => {
        if (mounted) setAuthLoading(false);
      });

    const { data: listener } = sosyncSupabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      if (event === 'SIGNED_OUT' || !session?.user) {
        clearAuthSession();
      } else {
        syncSession(session);
      }
    });

    return () => {
      mounted = false;
      listener?.subscription?.unsubscribe();
    };
  }, [clearAuthSession, syncSession]);

  /**
   * Public citizen registration.
   * Database trigger enforces role = 'citizen' regardless of metadata.
   */
  const registerCitizen = useCallback(async ({ name, email, password, phone }) => {
    if (!isSosyncSupabaseConfigured || !sosyncSupabase) {
      return { success: false, message: 'Supabase is not configured in .env.' };
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone?.trim() || '';

    const { data, error } = await sosyncSupabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: {
          full_name: cleanName,
          phone: cleanPhone,
          portal: 'citizen',
        },
      },
    });

    if (error) {
      logDevAuthError('registerCitizen signUp failed', error);
      return { success: false, message: error.message };
    }

    // Supabase returns an empty identities array when email already exists and confirmation is on
    if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      return {
        success: false,
        message: 'An account with this email is already registered. Please sign in instead.',
      };
    }

    // If a session is active immediately, verify the sosync_users profile row exists (fallback if trigger didn't run)
    if (data.session && data.user) {
      const { data: existingProfile, error: lookupErr } = await sosyncSupabase
        .from('sosync_users')
        .select('user_id')
        .eq('user_id', data.user.id)
        .maybeSingle();

      if (lookupErr) {
        logDevAuthError('registerCitizen profile lookup failed', lookupErr);
      } else if (!existingProfile) {
        const { error: insertErr } = await sosyncSupabase
          .from('sosync_users')
          .insert({
            user_id: data.user.id,
            name: cleanName,
            phone: cleanPhone || null,
            email: cleanEmail,
            role: 'citizen',
            approval_status: 'approved',
          });

        if (insertErr && insertErr.code !== '23505') {
          logDevAuthError('registerCitizen fallback profile insert failed', insertErr);
          return {
            success: false,
            message: insertErr.message || 'Account created, but saving citizen profile failed.',
          };
        }
      }

      await syncSession(data.session);
    }

    return {
      success: true,
      requiresEmailConfirmation: !data.session,
      message: data.session
        ? 'Citizen account created and signed in.'
        : 'Registration successful! Please verify your email before logging in.',
    };
  }, [syncSession]);

  /**
   * Public officer registration/application.
   * Creates a pending officer application while keeping sosync_users.role = 'citizen'
   * until an admin approves the application.
   */
  const registerOfficerApplication = useCallback(async ({
    name,
    email,
    password,
    phone,
    badgeId,
    requestedRole,
    agencyCode,
    rank,
  }) => {
    if (!isSosyncSupabaseConfigured || !sosyncSupabase) {
      return { success: false, message: 'Supabase is not configured in .env.' };
    }

    const safeRequestedRole = OFFICER_ROLES.includes(requestedRole) && requestedRole !== 'admin'
      ? requestedRole
      : 'responder';

    const { data, error } = await sosyncSupabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: name.trim(),
          phone: phone?.trim() || '',
          portal: 'officer',
          badge_id: badgeId.trim(),
          requested_role: safeRequestedRole,
          agency_code: agencyCode?.trim() || '',
          rank: rank?.trim() || 'Duty Officer',
        },
      },
    });

    if (error) {
      logDevAuthError('registerOfficerApplication signUp failed', error);
      return { success: false, message: error.message };
    }

    if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      return {
        success: false,
        message: 'An account with this email is already registered. Please sign in on Officer Login.',
      };
    }

    // Do not keep an unapproved officer logged into the officer portal
    if (data.session) {
      await sosyncSupabase.auth.signOut({ scope: 'local' });
      clearAuthSession();
    }

    return {
      success: true,
      requiresEmailConfirmation: !data.session,
      message:
        'Officer application submitted with Pending Approval status. An administrator must approve your role before you can access the Officer Portal.',
    };
  }, [clearAuthSession]);

  /**
   * Citizen email/password sign-in.
   */
  const loginCitizen = useCallback(async (email, password) => {
    if (!isSosyncSupabaseConfigured || !sosyncSupabase) {
      return { success: false, message: 'Supabase is not configured in .env.' };
    }

    const { data, error } = await sosyncSupabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      logDevAuthError('loginCitizen failed', error);
      return { success: false, message: error.message };
    }

    const hydrated = await syncSession(data.session);
    setAuthError('');
    return { success: true, user: hydrated };
  }, [syncSession]);

  /**
   * Officer email/password sign-in.
   * Rejects accounts that have not been approved for an officer/agency role.
   */
  const loginOfficer = useCallback(async (email, password) => {
    if (!isSosyncSupabaseConfigured || !sosyncSupabase) {
      return { success: false, message: 'Supabase is not configured in .env.' };
    }

    const { data, error } = await sosyncSupabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      logDevAuthError('loginOfficer failed', error);
      return { success: false, message: error.message };
    }

    const hydrated = await fetchSosyncUserProfile(data.user);
    const isApprovedOfficer =
      hydrated &&
      OFFICER_ROLES.includes(hydrated.role) &&
      hydrated.approvalStatus === 'approved' &&
      (!hydrated.officerProfile || hydrated.officerProfile.approval_status === 'approved');

    if (!isApprovedOfficer) {
      await sosyncSupabase.auth.signOut({ scope: 'local' });
      clearAuthSession();

      if (hydrated?.officerProfile?.approval_status === 'pending' || hydrated?.approvalStatus === 'pending') {
        return {
          success: false,
          pendingApproval: true,
          message: 'Your officer application is still pending administrator approval.',
        };
      }
      if (hydrated?.officerProfile?.approval_status === 'rejected' || hydrated?.approvalStatus === 'rejected') {
        return {
          success: false,
          message: 'Your officer application was declined. Contact your agency administrator.',
        };
      }
      return {
        success: false,
        message: 'This account does not have an approved officer/agency role. Use the User Login page for citizen access.',
      };
    }

    setAuthSession(hydrated);
    setAuthError('');
    return { success: true, user: hydrated };
  }, [clearAuthSession, fetchSosyncUserProfile, setAuthSession]);

  const refreshProfile = useCallback(async () => {
    if (!sosyncSupabase) return null;
    const { data } = await sosyncSupabase.auth.getSession();
    return syncSession(data?.session || null);
  }, [syncSession]);

  const logout = useCallback(async () => {
    if (sosyncSupabase) {
      await sosyncSupabase.auth.signOut({ scope: 'local' });
    }
    clearAuthSession();
  }, [clearAuthSession]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        authLoading,
        authError,
        isSupabaseConfigured: isSosyncSupabaseConfigured,
        login: loginCitizen,
        loginCitizen,
        loginOfficer,
        register: registerCitizen,
        registerCitizen,
        registerOfficerApplication,
        refreshProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
