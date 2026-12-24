import { supabase } from "./supabase/client";
import { UserProfile } from "./types";

export const retroAuth = {
    signIn: async (email: string, password: string) => {
        return await supabase.auth.signInWithPassword({ email, password });
    },
    /** Codes typed in, never links (owner, Dec 2026). The emails must therefore carry
     *  `{{ .Token }}`: supabase/email-templates has the two texts. */
    signUp: async (email: string, password: string, playerName: string) => {
        return await supabase.auth.signUp({ email, password, options: { data: { player_name: playerName } } });
    },
    confirmSignUp: async (email: string, token: string) => {
        return await supabase.auth.verifyOtp({ email, token, type: 'signup' });
    },
    resendSignUp: async (email: string) => {
        return await supabase.auth.resend({ type: 'signup', email });
    },
    askPasswordReset: async (email: string) => {
        return await supabase.auth.resetPasswordForEmail(email);
    },
    confirmPasswordReset: async (email: string, token: string) => {
        return await supabase.auth.verifyOtp({ email, token, type: 'recovery' });
    },
    updateUserPassword: async (newPassword: string) => {
        return await supabase.auth.updateUser({ password: newPassword });
    },
    signOut: async () => {
        return await supabase.auth.signOut();
    },
    getSession: async () => {
        const { data } = await supabase.auth.getSession();
        return data.session;
    },
    getUser: async () => {
        const { data } = await supabase.auth.getUser();
        return data.user;
    },
    isAdmin: async (): Promise<boolean> => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return false;
        
        // Updated to check 'profiles' table for role='admin'
        const { data } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', user.id)
            .single();
            
        return (data as UserProfile)?.role === 'admin';
    }
};