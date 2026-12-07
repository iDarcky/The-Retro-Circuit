'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { QuizQuestion } from '@/components/finder/QuizQuestion';
import { FinderResults } from '@/components/finder/FinderResults';

// The questions live in lib so the server (admin insights) can read them too.
export { QUESTIONS } from '@/lib/finder/questions';
import { QUESTIONS } from '@/lib/finder/questions';

// --- CONFLICT LOGIC ---
export const checkBudgetConflict = (tier: string | null, budget: string | null) => {
    if (!tier || !budget) return null;

    if (tier === 'modern' && (budget === 'b_under_60' || budget === 'b_60_120')) {
        return {
            tierName: 'Switch/PS3',
            minBudget: 150,
            budgetVal: budget === 'b_under_60' ? 60 : 120,
            lowerTier: '2000s Handhelds (PSP/DS) or PS1/N64',
            lowerTierId: '2000s',
            minRequiredBudgetId: 'b_120_180'
        };
    }

    if (tier === '6thgen' && budget === 'b_under_60') {
        return {
            tierName: 'PS2/GameCube',
            minBudget: 100,
            budgetVal: 60,
            lowerTier: 'PS1/N64 and below',
            lowerTierId: '32bit',
            minRequiredBudgetId: 'b_60_120'
        };
    }

    return null;
};

const FinderFlowContent = () => {
    const router = useRouter();
    const searchParams = useSearchParams();
    const [isClient, setIsClient] = useState(false);
    const [conflictState, setConflictState] = useState<any>(null);

    useEffect(() => {
        setIsClient(true);
    }, []);

    const stepParam = searchParams.get('step') || 'q1';

    let stepIndex = 0;
    if (stepParam === 'results') {
        stepIndex = QUESTIONS.length;
    } else if (stepParam === 'conflict') {
        stepIndex = QUESTIONS.length + 1; // Special Step
    } else if (stepParam?.startsWith('q')) {
        const qNum = parseInt(stepParam.substring(1));
        if (!isNaN(qNum) && qNum >= 1 && qNum <= QUESTIONS.length) {
            stepIndex = qNum - 1;
        }
    }

    useEffect(() => {
        if (stepParam === 'conflict') {
            const tier = searchParams.get('target_tier');
            const budget = searchParams.get('budget_band');
            const conflict = checkBudgetConflict(tier, budget);
            if (conflict) {
                setConflictState(conflict);
            } else {
                // If somehow they landed here without a conflict, push them safely to q5
                const newParams = new URLSearchParams(searchParams.toString());
                newParams.set('step', 'q5');
                router.replace(`/finder?${newParams.toString()}`);
            }
        }
    }, [stepParam, searchParams, router]);

    const handleAnswer = (answer: string | string[]) => {
        const params = new URLSearchParams(searchParams.toString());
        const optionId = Array.isArray(answer) ? answer.join(',') : answer;

        // Q1 Logic
        if (stepIndex === 0) {
            params.set('profile', optionId);

            if (optionId === 'gift') {
                params.set('tone_mode', 'gift');
            } else {
                params.delete('tone_mode');
            }
        }

        // Q2 Logic
        if (stepIndex === 1) {
            params.set('form_factor_pref', optionId);
        }

        // Q3 Logic
        if (stepIndex === 2) {
            params.set('target_tier', optionId);
        }

        // Q4 Logic
        if (stepIndex === 3) {
            params.set('budget_band', optionId);
        }

        // Q5 Logic
        if (stepIndex === 4) {
            params.set('portability_pref', optionId);
        }

        // Q6 Logic
        if (stepIndex === 5) {
            params.set('setup_answer', optionId);
        }

        // Q7 Logic
        if (stepIndex === 6) {
            // Because Q7 is multi-select, answer might be an array or string
            params.set('features', optionId);
        }

        // Q8 Logic
        if (stepIndex === 7) {
            params.set('aesthetic_pref', optionId);
        }

        // Navigation
        if (stepIndex === 3) {
            // STEP 4 (Budget) completed - verify for conflict *immediately*
            const tier = params.get('target_tier');
            const budget = params.get('budget_band');
            const conflict = checkBudgetConflict(tier, budget);
            if (conflict) {
                params.set('step', 'conflict');
                router.push(`/finder?${params.toString()}`);
                return;
            }
            params.set('step', `q5`);
        } else if (stepIndex < QUESTIONS.length - 1) {
            params.set('step', `q${stepIndex + 2}`);
        } else {
            params.set('step', 'results');
        }

        router.push(`/finder?${params.toString()}`);
    };

    const resolveConflict = (action: 'lower_tier' | 'increase_budget' | 'ignore') => {
        const params = new URLSearchParams(searchParams.toString());

        if (action === 'lower_tier' && conflictState) {
            params.set('target_tier', conflictState.lowerTierId);
        } else if (action === 'increase_budget' && conflictState) {
            params.set('budget_band', conflictState.minRequiredBudgetId);
        }

        // Always continue to Q5 after resolving a Q4 conflict
        params.set('step', 'q5');
        setConflictState(null);
        router.push(`/finder?${params.toString()}`);
    };

    const handleRestart = () => {
        router.push('/finder');
    };

    if (!isClient) return null;

    return (
        <div className="relative pb-12">
            {stepIndex >= 0 && stepIndex < QUESTIONS.length && (
                <QuizQuestion
                    question={QUESTIONS[stepIndex].question}
                    subtitle={QUESTIONS[stepIndex].subtitle}
                    options={QUESTIONS[stepIndex].options as any}
                    onAnswer={handleAnswer}
                    stepNumber={stepIndex + 1}
                    totalSteps={QUESTIONS.length}
                    isOptional={(QUESTIONS[stepIndex] as any).isOptional}
                    isBonus={(QUESTIONS[stepIndex] as any).isBonus}
                    multiSelect={(QUESTIONS[stepIndex] as any).multiSelect}
                />
            )}

            {stepParam === 'conflict' && conflictState && (
                <div className="max-w-2xl mx-auto p-8 bg-zinc-900 border border-orange-500/50 relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-orange-500 to-red-500"></div>
                    <h2 className="text-2xl font-pixel text-orange-400 mb-4">Your picks clash a bit — here’s the trade-off</h2>
                    <p className="text-zinc-300 font-mono text-sm mb-8 leading-relaxed">
                        Devices that can run <strong className="text-white">{conflictState.tierName}</strong> reliably start above <strong className="text-white">${conflictState.minBudget}</strong>.
                        Under <strong className="text-white">${conflictState.budgetVal}</strong>, the best experience is typically <strong className="text-white">{conflictState.lowerTier}</strong>.
                    </p>

                    <div className="flex flex-col gap-3">
                        <button
                            onClick={() => resolveConflict('lower_tier')}
                            className="bg-white text-black hover:bg-zinc-200 font-pixel text-xs py-4 px-6 text-left"
                        >
                            <span className="text-zinc-500 mr-2">[RECOMMENDED]</span>
                            Show best under ${conflictState.budgetVal} for {conflictState.lowerTier}
                        </button>
                        <button
                            onClick={() => resolveConflict('increase_budget')}
                            className="border border-white/20 text-white hover:bg-white/10 font-pixel text-xs py-4 px-6 text-left transition-colors"
                        >
                            Show the cheapest devices that can do {conflictState.tierName}
                        </button>
                        <button
                            onClick={() => resolveConflict('ignore')}
                            className="text-zinc-500 hover:text-white font-mono text-xs py-4 px-6 text-center underline decoration-zinc-800 underline-offset-4 transition-colors"
                        >
                            Show closest match (Show best overall even if over budget)
                        </button>
                    </div>
                </div>
            )}

            {stepIndex === QUESTIONS.length && stepParam === 'results' && (
                <div className="mt-8 pt-8 border-t border-zinc-800">
                    <FinderResults onRestart={handleRestart} />
                </div>
            )}
        </div>
    );
};

export const FinderFlow = () => {
    return (
        <Suspense fallback={<div className="min-h-screen bg-bg-primary" />}>
            <FinderFlowContent />
        </Suspense>
    );
};
