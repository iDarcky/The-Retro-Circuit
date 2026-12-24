import { type FC } from 'react';
import Bit from '../brand/Bit';
import { READ } from '../look/styles';

/**
 * The loading state: Bit and a "Loading" line on the dark page. Quiet on purpose: no spinner, no
 * glow, no coloured top (the next page may wear another colour), and it waits a beat before
 * showing so fast page changes never flash it. It fills the screen, so the footer does not show and
 * then jump away when the page arrives.
 */
const RetroLoader: FC<{ page?: string }> = ({ page }) => {
  return (
    <div
      data-page={page}
      data-look="page"
      role="status"
      aria-live="polite"
      className={`w-full grow min-h-screen flex flex-col items-center justify-center gap-4 p-5 bg-surface-page text-fg-secondary ${READ}`}
    >
      <div className="flex flex-col items-center gap-4 motion-safe:animate-[dsLoaderIn_200ms_ease-out_250ms_both]">
        <Bit size={120} />
        <p className="text-[20px]">Loading<span aria-hidden="true" className="ds-cursor">_</span></p>
      </div>
    </div>
  );
};

export default RetroLoader;
