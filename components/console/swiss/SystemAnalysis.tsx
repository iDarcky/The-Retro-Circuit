'use client';

interface SystemAnalysisProps {
    description: string;
}

export default function SystemAnalysis({ description }: SystemAnalysisProps) {
    if (!description) return null;

    return (
        <div className="text-ds-body text-fg-secondary leading-relaxed whitespace-pre-line max-w-[72ch]">
            {description}
        </div>
    );
}
