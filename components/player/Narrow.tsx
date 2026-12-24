import type { ReactNode } from 'react';
import { Look } from '../look/Look';

/** The one-column pages of an account: signing in, picking a name, adding a game. */
export const Narrow = ({ children }: { children: ReactNode }) => (
    <Look page="home" tone="violet">
        <div className="w-full max-w-[600px] mx-auto px-5 pt-9 lg:pt-14 pb-14 lg:pb-20">{children}</div>
    </Look>
);
export const Title = ({ children }: { children: ReactNode }) => <h1 className="text-[42px] lg:text-[48px] leading-[1.05] font-extrabold tracking-[-0.02em]">{children}</h1>;

/** A message above a form. */
export const Say = ({ kind, children }: { kind: 'error' | 'success'; children: ReactNode }) => (
    <p role={kind === 'error' ? 'alert' : 'status'} className={`px-4 py-3 border-2 ${kind === 'error' ? 'border-status-error' : 'border-status-success'}`}>{children}</p>
);
