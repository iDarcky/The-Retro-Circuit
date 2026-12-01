import { type FC } from 'react';
import Bit from '../brand/Bit';

/**
 * The loading state in the design system: Bit and a small "Loading_" line in the page colour
 * (inherited from the nearest data-page, violet by default). Quiet on purpose: no spinner, no
 * glow, and it waits a beat before showing so fast page changes never flash it.
 */
const RetroLoader: FC<{ page?: string }> = ({ page }) => {
  return (
    <div
      data-page={page}
      role="status"
      aria-live="polite"
      className="w-full min-h-[50vh] flex flex-col items-center justify-center gap-5 p-4 motion-safe:animate-[dsLoaderIn_200ms_ease-out_250ms_both]"
    >
      <Bit size={88} />
      <p className="font-mono text-ds-label text-fg-secondary">
        Loading<span aria-hidden="true" className="ds-cursor text-page">_</span>
      </p>
    </div>
  );
};

export default RetroLoader;
