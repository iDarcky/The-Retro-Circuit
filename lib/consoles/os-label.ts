const OS_LABEL: Record<string, string> = {
    android: 'Android', linux: 'Linux', windows: 'Windows', steamos: 'SteamOS', proprietary: 'Own OS', other: 'Other OS',
};

/** `os_family` as people write it: "steamos" becomes "SteamOS". */
export function osLabel(os?: string | null) {
    if (!os) return null;
    return OS_LABEL[os.toLowerCase()] ?? os.charAt(0).toUpperCase() + os.slice(1);
}
