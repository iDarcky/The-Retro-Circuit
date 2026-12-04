/**
 * CPU core designs and the year each came out. The variant editor offers these names
 * in the core rows and fills the year from here. Comparisons rank a newer core above
 * a faster-clocked old one, so the year matters more than the clock.
 */
export const CORE_YEARS: Record<string, number> = {
    'Cortex-X4': 2023, 'Cortex-X3': 2022, 'Cortex-X2': 2021, 'Cortex-X1': 2020,
    'Cortex-A720': 2023, 'Cortex-A715': 2022, 'Cortex-A710': 2021, 'Cortex-A520': 2023, 'Cortex-A510': 2021,
    'Cortex-A78': 2020, 'Cortex-A77': 2019, 'Cortex-A76': 2018, 'Cortex-A75': 2017, 'Cortex-A73': 2016, 'Cortex-A72': 2015,
    'Cortex-A57': 2012, 'Cortex-A55': 2017, 'Cortex-A53': 2012, 'Cortex-A35': 2015,
    'Cortex-A17': 2014, 'Cortex-A15': 2010, 'Cortex-A9': 2007, 'Cortex-A8': 2005, 'Cortex-A7': 2011,
    'Cortex-M7': 2014, 'Cortex-M0+': 2012,
    'ARM1176JZF-S': 2003, 'ARM926EJ-S': 2001, 'ARM920T': 1999, 'ARM940T': 1999,
    'Zen': 2017, 'Zen 2': 2019, 'Zen 3': 2020, 'Zen 3+': 2022, 'Zen 4': 2022, 'Zen 5': 2024, 'Zen 5c': 2024,
    'XBurst': 2005, 'Scorpion': 2008, 'Krait 400': 2013, 'Xtensa LX6': 2013,
    'Motorola 68000': 1979, 'MIPS R4000': 1991, 'MIPS 24KEc': 2003,
};
export const CORE_NAMES = Object.keys(CORE_YEARS);
