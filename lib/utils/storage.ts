/**
 * Built-in storage is saved once, in MB (`storage_mb`, fractions allowed for KB-sized
 * storage on old devices). These turn it into what pages show and compare.
 */
export function storageLabel(mb: number | string | null | undefined): string | null {
    const n = Number(mb);
    if (!mb || !Number.isFinite(n) || n <= 0) return null;
    const trim = (x: number) => String(Math.round(x * 10) / 10);
    if (n >= 1024 * 1024) return `${trim(n / (1024 * 1024))} TB`;
    if (n >= 1024) return `${trim(n / 1024)} GB`;
    if (n >= 1) return `${trim(n)} MB`;
    return `${Math.round(n * 1024)} KB`;
}

/** Storage in GB as a plain number, for sorting and comparing (512 MB is 0.5). */
export function storageGb(mb: number | string | null | undefined): number | null {
    const n = Number(mb);
    return mb && Number.isFinite(n) && n > 0 ? n / 1024 : null;
}
