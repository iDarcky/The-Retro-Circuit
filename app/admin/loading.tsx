/** Shown inside the admin shell the moment a link is clicked, while the next screen loads. */
export default function AdminLoading() {
    return (
        <div className="px-4 md:px-8 pt-6 max-w-[1200px]" aria-busy="true" aria-label="Loading">
            <div className="h-3 w-40 bg-surface-raised mb-4" />
            <div className="h-7 w-72 bg-surface-raised mb-8 motion-safe:animate-pulse" />
            {[0, 1, 2].map(i => (
                <div key={i} className="-mt-px border border-line bg-surface-card h-14 flex items-center px-5">
                    <div className="h-4 w-48 bg-surface-raised motion-safe:animate-pulse" />
                </div>
            ))}
        </div>
    );
}
