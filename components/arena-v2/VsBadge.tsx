/** The "VS" stamped on the seam between the two halves. */
export default function VsBadge({ className = '' }: { className?: string }) {
    return <span aria-hidden="true" className={`block bg-[#17131f] text-white font-pixel text-[18px] lg:text-[24px] leading-none px-3 py-3 lg:px-4 lg:py-4 ${className}`}>VS</span>;
}
