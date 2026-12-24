'use client';

import { useState, useEffect, type FormEvent, type ChangeEvent } from 'react';
import { useRouter } from 'next/navigation';
import { retroAuth } from '../../lib/auth';
import { supabase } from '../../lib/supabase/client';
import { Band, Look } from '../../components/look/Look';
import { TextField } from '../../components/look/controls';
import { button, COLUMN } from '../../components/look/styles';

export default function LoginPage() {
    const router = useRouter();

    // Auth State
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');

    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState<{ type: 'error' | 'success', text: string } | null>(null);

    useEffect(() => {
        // If already logged in, redirect to profile
        const checkUser = async () => {
            const currentUser = await retroAuth.getUser();
            if (currentUser) {
                router.replace('/profile');
            }
        };
        checkUser();

        const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
            if (event === "SIGNED_IN" && session) {
                // Redirect to profile on sign in
                router.replace('/profile');
            }
        });
        return () => subscription.unsubscribe();
    }, [router]);

    const handleAuth = async (e: FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setMessage(null);

        try {
            // 1. Perform Login
            const { error } = await retroAuth.signIn(email, password);
            if (error) throw error;

            // 2. Success - Redirect handled by onAuthStateChange listener or manual push
            setMessage({ type: 'success', text: 'Signed in. Taking you to your profile.' });
            router.push('/profile');

        } catch (err: any) {
            console.error(err);
            setMessage({ type: 'error', text: err.message || 'That did not work. Check your email and password.' });
        } finally {
            setLoading(false);
        }
    };

    return (
        <Look page="home" tone="violet" className="pb-10 lg:pb-16">
            <Band title="Sign in" />
            <div className={`${COLUMN} pt-9 lg:pt-14`}>
                <form onSubmit={handleAuth} className="max-w-[460px] flex flex-col gap-5">
                    {message && (
                        <p role={message.type === 'error' ? 'alert' : 'status'} className={`px-4 py-3 border-2 ${message.type === 'error' ? 'border-status-error' : 'border-status-success'}`}>
                            {message.text}
                        </p>
                    )}
                    <TextField
                        label="Email"
                        type="email"
                        required
                        autoComplete="email"
                        value={email}
                        onChange={(e: ChangeEvent<HTMLInputElement>) => setEmail(e.target.value)}
                    />
                    <TextField
                        label="Password"
                        type="password"
                        required
                        autoComplete="current-password"
                        value={password}
                        onChange={(e: ChangeEvent<HTMLInputElement>) => setPassword(e.target.value)}
                    />
                    <button type="submit" disabled={loading} className={`${button.main} mt-1`}>{loading ? 'Signing in…' : 'Sign in'}</button>
                </form>
            </div>
        </Look>
    );
}
