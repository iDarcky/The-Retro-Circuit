'use client';

import { useState, type FC, useEffect, useCallback, useRef } from 'react';
import { addConsoleVariant, updateConsoleVariant, getVariantsByConsole } from '../../app/actions';
import { aspectRatioOf, ppiOf } from '../../lib/utils/aspect-ratio';
import { ConsoleVariantSchema, VariantInputProfileSchema, VARIANT_FORM_GROUPS, ConsoleVariant } from '../../lib/types';
import { AdminInput } from './AdminInput';
import ImageUpload from '../ui/ImageUpload';
import { EmulationForm } from './EmulationForm';
import { adminInputClass, adminLabelClass, adminNoteClass, adminErrorClass, isFilled, Counter, EditorSection, mainBtn, type SaveState } from './shell/ui';

interface VariantFormProps {
    consoleList: { name: string, id: string }[];
    preSelectedConsoleId?: string | null;
    initialData?: ConsoleVariant | null; // For Edit Mode
    onSuccess: (msg: string) => void;
    onError: (msg: string) => void;
    /** Edit mode only: save a moment after each change instead of on a button. */
    autosave?: boolean;
    /** Save progress, for the editor's save bar. */
    onStatus?: (state: SaveState, message?: string) => void;
    /** One narrow column (focus mode): the section menu becomes a dropdown. */
    narrow?: boolean;
    /** Create mode: called with the new variant's id once it exists. */
    onCreated?: (id: string | null) => void;
}

// Columns stored in MHz that the form offers GHz/MHz entry for.
// Fields tagged with `subGroup` render as side-by-side columns rather than one long
// stack; a `{ subHeader, column: true }` entry declares the column and its order.
const buildSubColumns = (fields: any[]): { title: string, fields: any[] }[] => {
    const order: string[] = [];
    for (const f of fields) if (f.subHeader && f.column) order.push(f.subHeader);
    return order
        .map(title => ({ title, fields: fields.filter(f => f.subGroup === title) }))
        .filter(col => col.fields.length > 0);
};

const SECOND_SCREEN_KEYS = [
    'second_screen_size', 'second_screen_resolution_x', 'second_screen_resolution_y',
    'second_screen_refresh_rate', 'second_screen_nits', 'second_screen_touch',
] as const;

// Which submitted keys belong to `variant_input_profile` rather than `console_variants`.
// Derived from the schema, never hand-listed: the two tables are merged into one form and
// one Zod object, so a key missing from this set is silently posted to console_variants and
// the save dies with "Could not find the 'x' column of 'console_variants'". That is exactly
// how `system_button_set` broke the editor.
const INPUT_PROFILE_KEYS = Object.keys(VariantInputProfileSchema.shape);

/* Every field, by key, for error messages that name the field. */
const FIELDS_BY_KEY: Record<string, any> = Object.fromEntries(
    (VARIANT_FORM_GROUPS as any[])
        .flatMap(g => g.fields)
        .filter((f: any) => f.key)
        .map((f: any) => [f.key, f]),
);

const CLOCK_FIELD_KEYS = ['cpu_clock_min_mhz', 'cpu_clock_max_mhz', 'gpu_clock_min_mhz', 'gpu_clock_mhz'] as const;

const DATE_PATTERNS = {
    year: /^\d{4}$/,
    month: /^\d{4}-(0[1-9]|1[0-2])$/,
    day: /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/,
} as const;

const DATE_HINTS = {
    year: 'Enter a 4-digit year, e.g. 2026.',
    month: 'Pick a year and a month.',
    day: 'Enter a real calendar date (YYYY-MM-DD).',
} as const;

const MONTH_OPTIONS = [
    { value: '', label: '-- Month --' },
    ...['January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December']
        .map((label, i) => ({ value: String(i + 1).padStart(2, '0'), label })),
];

/* Section names as people say them. The groups themselves (and their order, which is
 * the console page's order) live in VARIANT_FORM_GROUPS. */
const SECTION_TITLES: Record<string, string> = {
    'IDENTITY & RELEASE': 'Variant basics',
    'PLATFORM / OS': 'Platform',
    'SILICON': 'Silicon',
    'MEMORY & STORAGE': 'Memory & storage',
    'DISPLAY': 'Display',
    'INPUT': 'Input',
    'CONNECTIVITY': 'Connectivity',
    'POWER & THERMALS': 'Power & thermals',
    'CHASSIS': 'Chassis',
    'AUDIO & SENSORS': 'Audio & sensors',
};
const sectionTitle = (t: string) => SECTION_TITLES[t] ?? (t.charAt(0) + t.slice(1).toLowerCase());
const sectionId = (t: string) => 'vs-' + t.toLowerCase().replace(/[^a-z]+/g, '-');

/* Old free-text columns kept as fallbacks for the structured ones. Shown last in their
 * section under their own heading, so nobody fills them in by mistake. */
const LEGACY_KEYS = new Set(['soc', 'cpu_model', 'gpu_model', 'charge_port_position']);

/* Fields that do not count towards a section's filled counter: worked out by the form
 * itself, or optional by design. */
const UNCOUNTED_KEYS = new Set(['ppi', 'second_screen_ppi', 'input_confidence', 'input_notes', 'model_no', 'slug', 'image_url', 'is_default', ...LEGACY_KEYS]);

export const VariantForm: FC<VariantFormProps> = ({ consoleList, preSelectedConsoleId, initialData, onSuccess, onError, autosave = false, onStatus, narrow = false, onCreated }) => {
    const [formData, setFormData] = useState<Record<string, any>>({});
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
    const [loading, setLoading] = useState(false);

    const isEditMode = !!initialData;
    // The first two sections start open; the rest open on click or from the menu.
    const [openSections, setOpenSections] = useState<Record<string, boolean>>(() => {
        const o: Record<string, boolean> = {};
        (VARIANT_FORM_GROUPS as any[]).forEach((g, i) => { o[g.title] = i < 2; });
        return o;
    });
    const [onlyEmpty, setOnlyEmpty] = useState(false);

    /* A hand-typed aspect ratio wins over the derived one. Latched rather than compared
     * against the computed value, so clearing the field to blank also counts as a
     * decision and is not immediately refilled. */
    const [aspectRatioTouched, setAspectRatioTouched] = useState(false);
    const [secondAspectTouched, setSecondAspectTouched] = useState(false);

    const [existingVariants, setExistingVariants] = useState<ConsoleVariant[]>([]);
    const [selectedTemplate, setSelectedTemplate] = useState<string>('');
    const [pendingEmulationData, setPendingEmulationData] = useState<any>(null);

    const [ramInput, setRamInput] = useState<{ value: string | number, unit: 'GB' | 'MB' }>({ value: '', unit: 'GB' });
    // Storage is stored in MB like RAM, so 512 MB and 2 TB both fit in one column.
    const [storageInput, setStorageInput] = useState<{ value: string | number, unit: 'MB' | 'GB' | 'TB' }>({ value: '', unit: 'GB' });
    // Keyed by column name so any clock field (CPU min/max, GPU) gets the same
    // GHz/MHz entry without another pair of hardcoded state slots.
    type ClockInput = { value: string | number, unit: 'GHz' | 'MHz' };
    const [clockInputs, setClockInputs] = useState<Record<string, ClockInput>>({});

    // Date Logic
    const [datePrecision, setDatePrecision] = useState<'year' | 'month' | 'day' | ''>('');
    const [dateValue, setDateValue] = useState<string>(''); // YYYY, YYYY-MM, or YYYY-MM-DD
    const [dateError, setDateError] = useState<string>('');
    const [showSecondScreen, setShowSecondScreen] = useState(false);

    const handleInputChange = useCallback((key: string, value: any) => {
        if (key === 'aspect_ratio') setAspectRatioTouched(true);
        if (key === 'second_screen_aspect_ratio') setSecondAspectTouched(true);
        setFormData(prev => ({ ...prev, [key]: value }));
        setFieldErrors(prev => {
            if (!prev[key]) return prev;
            const next = { ...prev };
            delete next[key];
            return next;
        });
    }, []);

    useEffect(() => {
        if (initialData) {
            // Flatten input profile data if present
            const flattenedData = { ...initialData };

            // Normalize: API fixes should handle array unwrapping, but safety check here
            let profile = initialData.variant_input_profile;
            if (Array.isArray(profile)) profile = profile[0];

            if (profile) {
                Object.assign(flattenedData, profile);
            }

            setFormData(flattenedData);
            setAspectRatioTouched(false);
            setSecondAspectTouched(false);
            setShowSecondScreen(SECOND_SCREEN_KEYS.some(k => {
                const v = (flattenedData as any)[k];
                return v !== null && v !== undefined && v !== '';
            }));
            const mb = Number(initialData.ram_mb);
            if (!isNaN(mb) && mb > 0) {
                if (mb >= 1024 && mb % 1024 === 0) {
                    setRamInput({ value: mb / 1024, unit: 'GB' });
                } else {
                    setRamInput({ value: mb, unit: 'MB' });
                }
            }

            const smb = Number((initialData as any).storage_mb);
            if (!isNaN(smb) && smb > 0) {
                if (smb % (1024 * 1024) === 0) setStorageInput({ value: smb / (1024 * 1024), unit: 'TB' });
                else if (smb % 1024 === 0) setStorageInput({ value: smb / 1024, unit: 'GB' });
                else setStorageInput({ value: smb, unit: 'MB' });
            }

            // Clock init — show GHz when the stored MHz divides cleanly, else MHz.
            const nextClocks: Record<string, ClockInput> = {};
            for (const key of CLOCK_FIELD_KEYS) {
                const mhz = Number((initialData as any)[key]);
                if (!isNaN(mhz) && mhz > 0) {
                    nextClocks[key] = mhz >= 1000
                        ? { value: Number((mhz / 1000).toFixed(3)), unit: 'GHz' }
                        : { value: mhz, unit: 'MHz' };
                }
            }
            setClockInputs(nextClocks);

            // Date Init
            if (initialData.release_date_precision) {
                setDatePrecision(initialData.release_date_precision as any);
                if (initialData.release_date) {
                    const [y, m] = initialData.release_date.split('-');
                    if (initialData.release_date_precision === 'year') setDateValue(y);
                    else if (initialData.release_date_precision === 'month') setDateValue(`${y}-${m}`);
                    else setDateValue(initialData.release_date);
                }
            }

        } else if (preSelectedConsoleId) {
            // Force update formData when preSelectedConsoleId changes
            setFormData(prev => ({ ...prev, console_id: preSelectedConsoleId }));
        }
    }, [initialData, preSelectedConsoleId]); // Dependency array handles prop changes

    const handleRamChange = (newVal: string | number, newUnit: 'GB' | 'MB') => {
        setRamInput({ value: newVal, unit: newUnit });
        const val = Number(newVal);
        if (!isNaN(val)) {
            handleInputChange('ram_mb', newUnit === 'GB' ? val * 1024 : val);
        } else {
            handleInputChange('ram_mb', 0);
        }
    };

    // CPU clusters live in formData as a plain array; the repeater edits it in place.
    const clusters: any[] = Array.isArray(formData.cpu_clusters) ? formData.cpu_clusters : [];

    const setClusters = (next: any[]) => {
        handleInputChange('cpu_clusters', next.length > 0 ? next : null);
    };
    const updateCluster = (i: number, key: string, raw: string) => {
        const next = clusters.map((c, idx) => idx !== i ? c : {
            ...c,
            [key]: key === 'core' ? raw : (raw === '' ? null : Number(raw)),
        });
        setClusters(next);
    };
    const addCluster = () => setClusters([...clusters, { count: null, core: '', clock_mhz: null, uarch_year: null }]);
    const removeCluster = (i: number) => setClusters(clusters.filter((_, idx) => idx !== i));

    // Sum of the cluster counts. Displayed in the widget and written on save.
    const derivedCores = clusters.reduce((sum: number, c: any) => sum + (Number(c?.count) || 0), 0);

    const STORAGE_MULT = { MB: 1, GB: 1024, TB: 1024 * 1024 } as const;

    const handleStorageChange = (newVal: string | number, newUnit: 'MB' | 'GB' | 'TB') => {
        setStorageInput({ value: newVal, unit: newUnit });
        const val = Number(String(newVal).replace(',', '.'));
        handleInputChange('storage_mb', !isNaN(val) && val > 0 ? Math.round(val * STORAGE_MULT[newUnit]) : null);
    };

    const handleClockChange = (key: string, newVal: string | number, newUnit: 'GHz' | 'MHz') => {
        setClockInputs(prev => ({ ...prev, [key]: { value: newVal, unit: newUnit } }));

        // "1,05" is what a comma-decimal keyboard produces. Number() reads that as NaN
        // and would silently blank the field, so normalise before parsing.
        const val = Number(String(newVal).replace(',', '.'));
        if (!isNaN(val) && val > 0) {
            handleInputChange(key, newUnit === 'GHz' ? Math.round(val * 1000) : val);
        } else {
            handleInputChange(key, null);
        }
    };

    // Date Handler.
    //
    // Validate the shape rather than the string length. A length check let
    // "09-2026" (a MM-YYYY typed into a browser that has no <input type="month">
    // and falls back to a text box) through as a valid month, and the resulting
    // "09-2026-01" reached Postgres as a date. Future dates are fine — an
    // unreleased device is expected to have one.
    useEffect(() => {
        if (!datePrecision || !dateValue) {
            setDateError('');
            handleInputChange('release_date', null);
            handleInputChange('release_date_precision', null);
            handleInputChange('release_year', null);
            return;
        }

        const match = dateValue.match(DATE_PATTERNS[datePrecision]);
        if (!match) {
            setDateError(DATE_HINTS[datePrecision]);
            handleInputChange('release_date', null);
            handleInputChange('release_date_precision', null);
            handleInputChange('release_year', null);
            return;
        }

        // A real calendar day, so 2026-02-31 is rejected rather than rolled over.
        if (datePrecision === 'day') {
            const [y, m, d] = dateValue.split('-').map(Number);
            const probe = new Date(Date.UTC(y, m - 1, d));
            if (probe.getUTCMonth() !== m - 1 || probe.getUTCDate() !== d) {
                setDateError(DATE_HINTS.day);
                handleInputChange('release_date', null);
                handleInputChange('release_date_precision', null);
                handleInputChange('release_year', null);
                return;
            }
        }

        setDateError('');
        const year = dateValue.slice(0, 4);
        const fullDate =
            datePrecision === 'year' ? `${year}-01-01`
            : datePrecision === 'month' ? `${dateValue}-01`
            : dateValue;

        handleInputChange('release_date', fullDate);
        handleInputChange('release_date_precision', datePrecision);
        handleInputChange('release_year', parseInt(year, 10));
    }, [datePrecision, dateValue, handleInputChange]);


    useEffect(() => {
        const fetchTemplates = async () => {
            const consoleId = formData.console_id;
            if (consoleId) {
                const variants = await getVariantsByConsole(consoleId);
                setExistingVariants(variants);
                setSelectedTemplate('');
            } else {
                setExistingVariants([]);
            }
        };
        fetchTemplates();
    }, [formData.console_id]);

    /* Derive PPI and aspect ratio from the panel dimensions.
     *
     * `aspectRatioOf` snaps to a standard ratio rather than reducing exactly: a 1200x752
     * panel is sold as 16:10, and the exact answer, 75:47, is true but useless.
     *
     * The ratio is still overridable — `aspectRatioTouched` latches the moment you type
     * in the field, and from then on resolution changes stop rewriting it. A spec sheet
     * beats arithmetic, and there was previously no way to say so: the input was
     * readOnly. */
    useEffect(() => {
        const size = parseFloat(formData.screen_size_inch);
        const w = parseFloat(formData.screen_resolution_x);
        const h = parseFloat(formData.screen_resolution_y);
        const ppi = ppiOf(w, h, size);
        const ratio = aspectRatioOf(w, h);
        if (ppi === null || ratio === null) return;
        setFormData(prev => {
            const nextRatio = aspectRatioTouched ? prev.aspect_ratio : ratio;
            if (prev.ppi === ppi && prev.aspect_ratio === nextRatio) return prev;
            return { ...prev, ppi, aspect_ratio: nextRatio };
        });
    }, [formData.screen_size_inch, formData.screen_resolution_x, formData.screen_resolution_y, aspectRatioTouched]);

    useEffect(() => {
        const size = parseFloat(formData.second_screen_size);
        const w = parseFloat(formData.second_screen_resolution_x);
        const h = parseFloat(formData.second_screen_resolution_y);
        const ppi = ppiOf(w, h, size);
        const ratio = aspectRatioOf(w, h);
        if (ppi === null || ratio === null) return;
        setFormData(prev => {
            const nextRatio = secondAspectTouched ? prev.second_screen_aspect_ratio : ratio;
            if (prev.second_screen_ppi === ppi && prev.second_screen_aspect_ratio === nextRatio) return prev;
            return { ...prev, second_screen_ppi: ppi, second_screen_aspect_ratio: nextRatio };
        });
    }, [formData.second_screen_size, formData.second_screen_resolution_x, formData.second_screen_resolution_y, secondAspectTouched]);

    const toggleSection = (title: string) => {
        setOpenSections(prev => ({ ...prev, [title]: !prev[title] }));
    };

    const handleTemplateSelect = (variantId: string) => {
        if (isEditMode) return;
        setSelectedTemplate(variantId);
        setFieldErrors({});
        setPendingEmulationData(null);

        if (!variantId) return;
        const template = existingVariants.find(v => v.id === variantId);
        if (template) {
            // Identity is per-variant and must not be copied. Everything else, release
            // date and price included, describes the same hardware family and should
            // carry over — retyping the release date on every configuration was the
            // single most repetitive thing about adding a variant.
            const { id, variant_name, slug, is_default, ...specs } = template;

            // Flatten specs (including Input Profile)
            const flattenedSpecs = { ...specs };

            // Explicitly handle variant_input_profile if it exists
            if (template.variant_input_profile) {
                // We must unwrap it or just spread it if it's already an object
                const profile = Array.isArray(template.variant_input_profile)
                    ? template.variant_input_profile[0]
                    : template.variant_input_profile;

                if (profile) {
                    Object.assign(flattenedSpecs, profile);
                }
            }

            // Handle Emulation Profile Staging
            if (template.emulation_profile) {
                setPendingEmulationData(template.emulation_profile);
            }

            setFormData(prev => ({
                ...flattenedSpecs, console_id: prev.console_id, variant_name: '', slug: '',
                is_default: false, image_url: template.image_url
            }));

            // The date and storage widgets hold their own state, so copying formData
            // alone left them blank while the record underneath was populated.
            if (template.release_date) {
                const prec = (template.release_date_precision as any) || 'day';
                setDatePrecision(prec);
                setDateValue(String(template.release_date).slice(0, prec === 'year' ? 4 : prec === 'month' ? 7 : 10));
                setDateError('');
            }
            const tsmb = Number((template as any).storage_mb);
            if (!isNaN(tsmb) && tsmb > 0) {
                if (tsmb % (1024 * 1024) === 0) setStorageInput({ value: tsmb / (1024 * 1024), unit: 'TB' });
                else if (tsmb % 1024 === 0) setStorageInput({ value: tsmb / 1024, unit: 'GB' });
                else setStorageInput({ value: tsmb, unit: 'MB' });
            } else {
                setStorageInput({ value: '', unit: 'GB' });
            }

            const mb = Number(template.ram_mb);
            if (!isNaN(mb) && mb > 0) {
                if (mb >= 1024 && mb % 1024 === 0) setRamInput({ value: mb / 1024, unit: 'GB' });
                else setRamInput({ value: mb, unit: 'MB' });
            } else {
                setRamInput({ value: '', unit: 'GB' });
            }

            const nextClocks: Record<string, ClockInput> = {};
            for (const key of CLOCK_FIELD_KEYS) {
                const mhz = Number((template as any)[key]);
                if (!isNaN(mhz) && mhz > 0) {
                    nextClocks[key] = mhz >= 1000
                        ? { value: Number((mhz / 1000).toFixed(3)), unit: 'GHz' }
                        : { value: mhz, unit: 'MHz' };
                }
            }
            setClockInputs(nextClocks);
            setShowSecondScreen(SECOND_SCREEN_KEYS.some(k => {
                const v = (template as any)[k];
                return v !== null && v !== undefined && v !== '';
            }));
        }
    };


    /* ---------- Saving ---------- */

    /** Validate and shape the form for the actions. Null (with field errors set) when invalid. */
    const buildPayload = (): any | null => {
        const rawVariant = { ...formData };
        // A new variant gets a slug from its name. Not on edits: autosave would freeze
        // the slug at whatever half-typed name was in the box at the first save.
        if (!isEditMode && rawVariant.variant_name && !rawVariant.slug) {
            rawVariant.slug = rawVariant.variant_name.toLowerCase().replace(/ /g, '-').replace(/[^\w-]+/g, '');
        }
        const result = ConsoleVariantSchema.safeParse(rawVariant);
        if (!result.success) {
            const newErrors: Record<string, string> = {};
            let errorGroup = '';
            result.error.issues.forEach(issue => {
                if (issue.path.length > 0) {
                    const fieldKey = issue.path[0].toString();
                    newErrors[fieldKey] = issue.message;
                    if (!errorGroup) {
                        const group = VARIANT_FORM_GROUPS.find(g => g.fields.some((f: any) => f.key && f.key === fieldKey));
                        if (group) errorGroup = group.title;
                    }
                }
            });
            setFieldErrors(newErrors);
            if (errorGroup) setOpenSections(prev => ({ ...prev, [errorGroup]: true }));
            const first = Object.keys(newErrors)[0];
            const label = first ? (FIELDS_BY_KEY[first]?.label ?? first) : 'a field';
            onStatus?.('error', `Not saved: check ${label}`);
            if (!autosave) onError(`Not saved: check ${label}.`);
            return null;
        }

        const validData = result.data as any;

        /* cpu_cores is the sum of the cluster counts, so it is derived rather than typed.
         * The clusters are the source of truth; this keeps the plain total available for
         * sorting and for the comparison table. */
        if (Array.isArray(validData.cpu_clusters) && validData.cpu_clusters.length > 0) {
            const total = validData.cpu_clusters.reduce(
                (sum: number, c: any) => sum + (Number(c?.count) || 0), 0);
            if (total > 0) validData.cpu_cores = total;
        }

        /* The console page and VS Mode still read storage_gb, which the form never wrote:
         * it only had a storage_mb box. Keep the two in step so an edit shows up. */
        const smb = Number(validData.storage_mb);
        if (!isNaN(smb) && smb >= 1024) validData.storage_gb = Math.round(smb / 1024);
        else if (validData.storage_mb === null) validData.storage_gb = null;

        const variantPayload: any = {};
        const inputProfilePayload: any = {};

        // Every input-profile key is sent, blanks as explicit null.
        INPUT_PROFILE_KEYS.forEach(key => {
            let val = validData[key];
            if (val === undefined || val === null || val === '') val = null;
            // NOT NULL in the database.
            if (key === 'input_confidence' && !val) val = 'unknown';
            inputProfilePayload[key] = val;
        });
        Object.keys(validData).forEach(key => {
            if (!INPUT_PROFILE_KEYS.includes(key)) variantPayload[key] = validData[key];
        });
        if (Object.keys(inputProfilePayload).length > 0) variantPayload.variant_input_profile = inputProfilePayload;
        if (!isEditMode && pendingEmulationData) variantPayload.emulation_profile = pendingEmulationData;

        setFieldErrors({});
        return variantPayload;
    };

    // Autosave bookkeeping: what was last written, and whether the form has settled
    // after loading (the date, PPI and ratio effects all write once on load).
    const lastSaved = useRef<string>('');
    const ready = useRef(false);
    const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const formRef = useRef(formData);
    formRef.current = formData;

    const persist = async (): Promise<boolean> => {
        const payload = buildPayload();
        if (!payload) return false;
        const snapshot = JSON.stringify(formRef.current);
        setLoading(true);
        onStatus?.('saving');
        try {
            const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error('The database took too long to answer')), 15000));
            const promise = isEditMode && initialData?.id
                ? updateConsoleVariant(initialData.id, payload)
                : addConsoleVariant(payload);
            const response: any = await Promise.race([promise, timeout]);
            if (!response.success) {
                onStatus?.('error', `Not saved: ${response.message}`);
                if (!autosave) onError(`Not saved: ${response.message}`);
                return false;
            }
            lastSaved.current = snapshot;
            onStatus?.('saved', response.message || undefined);
            if (!isEditMode) {
                onSuccess(response.message ? `Variant created (${response.message}).` : 'Variant created.');
                onCreated?.(response.id ?? null);
            }
            return true;
        } catch (error: any) {
            onStatus?.('error', `Not saved: ${error.message}`);
            if (!autosave) onError(`Not saved: ${error.message}`);
            return false;
        } finally {
            setLoading(false);
        }
    };
    const persistRef = useRef(persist);
    persistRef.current = persist;

    // Take a baseline once the load-time effects have run.
    useEffect(() => {
        if (!autosave || !isEditMode) return;
        ready.current = false;
        const t = setTimeout(() => {
            lastSaved.current = JSON.stringify(formRef.current);
            ready.current = true;
        }, 400);
        return () => clearTimeout(t);
    }, [initialData, autosave, isEditMode]);

    // Save a moment after the last change.
    useEffect(() => {
        if (!autosave || !isEditMode || !ready.current) return;
        if (JSON.stringify(formData) === lastSaved.current) return;
        onStatus?.('dirty');
        if (saveTimer.current) clearTimeout(saveTimer.current);
        saveTimer.current = setTimeout(() => { void persistRef.current(); }, 1200);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [formData]);

    // Leaving the variant (switching tabs, closing the page) saves what is pending.
    useEffect(() => () => {
        if (saveTimer.current) clearTimeout(saveTimer.current);
        if (autosave && ready.current && JSON.stringify(formRef.current) !== lastSaved.current) void persistRef.current();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    /* ---------- Fields ---------- */

    const fieldVisible = (f: any) =>
        !!f.key && !f.hidden && !f.subHeader && !f.key.startsWith('__') &&
        !(f.optionalGroup === 'second_screen' && !showSecondScreen);
    const countsTowards = (f: any) => fieldVisible(f) && f.type !== 'checkbox' && !UNCOUNTED_KEYS.has(f.key);
    const groupCount = (g: any) => {
        const fields = (g.fields as any[]).filter(countsTowards);
        return { filled: fields.filter(f => isFilled(formData[f.key])).length, total: fields.length };
    };

    const unitSelectClass = `${adminInputClass} w-20 shrink-0`;
    const errorBorder = (err?: string) => err ? '!border-status-error' : '';

    // One field. `inColumn` fields are stacked inside a sub-column and take no grid span.
    const renderField = (field: any, fieldIdx: number, inColumn: boolean) => {
        let colSpan = 'md:col-span-6';
        if (field.width === 'full') colSpan = 'md:col-span-12';
        if (field.width === 'third') colSpan = 'md:col-span-4';
        if (field.width === 'quarter') colSpan = 'md:col-span-3';
        if (field.width === 'two-thirds') colSpan = 'md:col-span-8';
        if (field.width === 'sixth') colSpan = 'md:col-span-2';
        // One column in focus mode: half-width boxes at 700px are too cramped to read.
        if (narrow) colSpan = field.width === 'quarter' || field.width === 'sixth' || field.width === 'third' ? 'md:col-span-6' : 'md:col-span-12';
        if (inColumn) colSpan = '';

        const key = field.key || `field-${fieldIdx}`;
        const error = field.key ? fieldErrors[field.key as keyof typeof fieldErrors] : undefined;

        // "Only empty fields": hide what is already filled, but never a field with an error.
        if (onlyEmpty && field.key && !error && countsTowards(field) && isFilled(formData[field.key])) return null;

        if (field.optionalGroup === 'second_screen' && !showSecondScreen) return null;

        if (field.type === 'custom_second_screen_toggle') {
            if (onlyEmpty && !showSecondScreen) return null;
            return (
                <div key="second-screen-toggle" className="md:col-span-12 pt-4 border-t border-line">
                    <label className="inline-flex items-center gap-3 cursor-pointer text-ds-label font-normal text-fg">
                        <input type="checkbox" checked={showSecondScreen} onChange={() => setShowSecondScreen(v => !v)} className="w-4 h-4 accent-violet-500" />
                        Has a second screen
                    </label>
                    {!showSecondScreen && <p className={adminNoteClass}>Only a handful of devices do. Leave this off for the rest.</p>}
                </div>
            );
        }

        if (field.type === 'custom_cpu_clusters') {
            // One row per big/little cluster, rendered one line each on the console page.
            const cell = `${adminInputClass} px-2`;
            return (
                <div key={key} className={colSpan}>
                    <span className={adminLabelClass}>{field.label}</span>
                    {clusters.length > 0 && (
                        <div className="grid grid-cols-[52px_1fr_80px_68px_40px] gap-1.5 mb-1 text-ds-caption text-fg-muted">
                            <span>Cores</span><span>Core name</span><span>MHz</span><span>Year</span><span />
                        </div>
                    )}
                    <div className="space-y-1.5">
                        {clusters.map((c: any, i: number) => (
                            <div key={i} className="grid grid-cols-[52px_1fr_80px_68px_40px] gap-1.5 items-center">
                                <input type="number" min="1" className={cell} placeholder="2" aria-label={`Cluster ${i + 1} core count`}
                                    value={c.count ?? ''} onChange={(e) => updateCluster(i, 'count', e.target.value)} />
                                <input type="text" className={cell} placeholder="Cortex-A78" aria-label={`Cluster ${i + 1} core name`}
                                    value={c.core ?? ''} onChange={(e) => updateCluster(i, 'core', e.target.value)} />
                                <input type="number" className={cell} placeholder="2400" aria-label={`Cluster ${i + 1} clock in MHz`}
                                    value={c.clock_mhz ?? ''} onChange={(e) => updateCluster(i, 'clock_mhz', e.target.value)} />
                                <input type="number" className={cell} placeholder="2020" aria-label={`Cluster ${i + 1} architecture year`}
                                    value={c.uarch_year ?? ''} onChange={(e) => updateCluster(i, 'uarch_year', e.target.value)} />
                                <button type="button" onClick={() => removeCluster(i)} aria-label={`Remove cluster ${i + 1}`}
                                    className="h-10 border border-line-strong text-fg-muted hover:text-status-error hover:border-status-error">×</button>
                            </div>
                        ))}
                    </div>
                    <button type="button" onClick={addCluster} className="mt-2 text-ds-label font-normal text-page hover:text-fg">
                        + Add cluster
                    </button>
                    <p className={adminNoteClass}>
                        Fastest cluster first. Architecture year ranks above clock: 2 GHz on a 2023 core beats 3 GHz on a 2016 one.
                        {derivedCores > 0 && <> Total cores: <span className="text-fg-secondary">{derivedCores}</span>, saved automatically.</>}
                    </p>
                </div>
            );
        }

        if (field.type === 'custom_date') {
            // Year and month are separate controls: Safari has no <input type="month">.
            const dateInputClass = `${adminInputClass} ${errorBorder(dateError)}`;
            const yearPart = dateValue.slice(0, 4);
            const monthPart = dateValue.slice(5, 7);
            const setYear = (y: string) => {
                const clean = y.replace(/\D/g, '').slice(0, 4);
                setDateValue(datePrecision === 'month' ? (monthPart ? `${clean}-${monthPart}` : clean) : clean);
            };
            const setMonth = (m: string) => setDateValue(m ? `${yearPart}-${m}` : yearPart);

            return (
                <div key="date-input" className={colSpan}>
                    <div className={`grid grid-cols-1 gap-4 ${narrow ? 'sm:grid-cols-2' : 'md:grid-cols-3'}`}>
                        <div>
                            <label className={adminLabelClass} htmlFor="release-precision">Release date known to</label>
                            <select id="release-precision" className={adminInputClass} value={datePrecision}
                                onChange={(e) => { setDatePrecision(e.target.value as any); setDateValue(''); }}>
                                <option value="">Not known</option>
                                <option value="year">The year</option>
                                <option value="month">The month</option>
                                <option value="day">The exact day</option>
                            </select>
                        </div>
                        {(datePrecision === 'year' || datePrecision === 'month') && (
                            <div>
                                <label className={adminLabelClass} htmlFor="release-year">Year</label>
                                <input id="release-year" type="text" inputMode="numeric" maxLength={4} className={dateInputClass}
                                    value={yearPart} onChange={(e) => setYear(e.target.value)} placeholder="YYYY" />
                            </div>
                        )}
                        {datePrecision === 'month' && (
                            <div>
                                <label className={adminLabelClass} htmlFor="release-month">Month</label>
                                <select id="release-month" className={dateInputClass} value={monthPart} onChange={(e) => setMonth(e.target.value)}>
                                    {MONTH_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.value ? o.label : 'Month'}</option>)}
                                </select>
                            </div>
                        )}
                        {datePrecision === 'day' && (
                            <div className={narrow ? '' : 'md:col-span-2'}>
                                <label className={adminLabelClass} htmlFor="release-day">Date</label>
                                <input id="release-day" type="date" className={dateInputClass} value={dateValue}
                                    onChange={(e) => setDateValue(e.target.value)} />
                            </div>
                        )}
                    </div>
                    {dateError && <p className={adminErrorClass}>{dateError}</p>}
                </div>
            );
        }

        if (field.type === 'custom_ram') {
            return (
                <div key={key} className={colSpan}>
                    <label className={adminLabelClass} htmlFor="ram-size">{field.label}</label>
                    <div className="flex gap-2">
                        <input id="ram-size" type="number" className={`${adminInputClass} ${errorBorder(error)}`}
                            value={ramInput.value} onChange={(e) => handleRamChange(e.target.value, ramInput.unit)} />
                        <select aria-label="RAM unit" className={unitSelectClass} value={ramInput.unit}
                            onChange={(e) => handleRamChange(ramInput.value, e.target.value as 'GB' | 'MB')}>
                            <option value="GB">GB</option><option value="MB">MB</option>
                        </select>
                    </div>
                    {error && <p className={adminErrorClass}>{error}</p>}
                </div>
            );
        }

        if (field.hidden) return null;

        if (field.type === 'tribool') {
            // Three states, because "nobody has checked" is not "no".
            const raw = formData[field.key];
            const val = raw === true ? 'true' : raw === false ? 'false' : '';
            return (
                <div key={key} className={colSpan}>
                    <label className={adminLabelClass} htmlFor={field.key}>{field.label}</label>
                    <select id={field.key} className={`${adminInputClass} ${val ? '' : 'text-fg-muted'}`} value={val}
                        onChange={(e) => handleInputChange(field.key, e.target.value === '' ? null : e.target.value === 'true')}>
                        <option value="">Unknown</option><option value="true">Yes</option><option value="false">No</option>
                    </select>
                    {field.note && <p className={adminNoteClass}>{field.note}</p>}
                </div>
            );
        }

        if (field.type === 'multiselect') {
            const current: string[] = Array.isArray(formData[field.key]) ? formData[field.key] : [];
            const toggle = (opt: string) => {
                const next = current.includes(opt) ? current.filter(o => o !== opt) : [...current, opt];
                handleInputChange(field.key, next.length ? next : null);
            };
            return (
                <div key={key} className={colSpan}>
                    <span className={adminLabelClass}>{field.label}</span>
                    <div className="flex flex-wrap gap-1.5">
                        {(field.options || []).map((opt: string) => {
                            const on = current.includes(opt);
                            return (
                                <button key={opt} type="button" onClick={() => toggle(opt)} aria-pressed={on}
                                    className={`h-8 px-3 border text-ds-label font-normal ${on ? 'bg-fg text-surface-page border-fg' : 'border-line-strong text-fg-secondary hover:border-fg-muted'}`}>
                                    {opt}
                                </button>
                            );
                        })}
                    </div>
                    {field.note && <p className={adminNoteClass}>{field.note}</p>}
                </div>
            );
        }

        if (field.type === 'custom_storage') {
            return (
                <div key={key} className={colSpan}>
                    <label className={adminLabelClass} htmlFor="storage-size">{field.label}</label>
                    <div className="flex gap-2">
                        <input id="storage-size" type="number" step="any" className={`${adminInputClass} ${errorBorder(error)}`}
                            value={storageInput.value} onChange={(e) => handleStorageChange(e.target.value, storageInput.unit)} />
                        <select aria-label="Storage unit" className={unitSelectClass} value={storageInput.unit}
                            onChange={(e) => handleStorageChange(storageInput.value, e.target.value as 'MB' | 'GB' | 'TB')}>
                            <option value="MB">MB</option><option value="GB">GB</option><option value="TB">TB</option>
                        </select>
                    </div>
                    {field.note && <p className={adminNoteClass}>{field.note}</p>}
                    {error && <p className={adminErrorClass}>{error}</p>}
                </div>
            );
        }

        if (field.type === 'custom_clock') {
            const inputState = clockInputs[field.key] || { value: '', unit: 'GHz' as const };
            return (
                <div key={key} className={colSpan}>
                    <label className={adminLabelClass} htmlFor={field.key}>{field.label}</label>
                    <div className="flex gap-2">
                        <input id={field.key} type="number" step="any" className={`${adminInputClass} ${errorBorder(error)}`}
                            value={inputState.value} onChange={(e) => handleClockChange(field.key, e.target.value, inputState.unit)} />
                        <select aria-label={`${field.label} unit`} className={unitSelectClass} value={inputState.unit}
                            onChange={(e) => handleClockChange(field.key, inputState.value, e.target.value as 'GHz' | 'MHz')}>
                            <option value="GHz">GHz</option><option value="MHz">MHz</option>
                        </select>
                    </div>
                    {field.note && <p className={adminNoteClass}>{field.note}</p>}
                    {error && <p className={adminErrorClass}>{error}</p>}
                </div>
            );
        }

        // A subHeader without `column` is a plain full-width divider.
        if (!field.key && field.subHeader) {
            return (
                <p key={`sub-${fieldIdx}`} className="md:col-span-12 text-ds-caption text-fg-muted border-b border-line pb-1">
                    {field.subHeader}
                </p>
            );
        }
        if (!field.key) return null;

        if (field.type === 'url' || field.key.includes('image_url')) {
            return (
                <div key={key} className={colSpan}>
                    <span className={adminLabelClass}>{field.label}</span>
                    <ImageUpload value={formData[field.key]} onChange={(url) => handleInputChange(field.key, url)} />
                    {field.note && <p className={adminNoteClass}>{field.note}</p>}
                </div>
            );
        }

        return (
            <div key={key} className={colSpan}>
                <AdminInput field={field} value={formData[field.key]} onChange={handleInputChange} error={error} />
            </div>
        );
    };

    /* ---------- Layout ---------- */

    const groups = VARIANT_FORM_GROUPS as any[];
    const showEmulation = isEditMode && !!initialData?.id;
    const menu = [
        ...groups.map(g => ({ id: sectionId(g.title), key: g.title, title: sectionTitle(g.title), ...groupCount(g) })),
        ...(showEmulation ? [{ id: 'vs-emulation', key: '__emulation', title: 'Emulation', filled: undefined as number | undefined, total: undefined as number | undefined }] : []),
    ];
    const totals = menu.reduce((a, m) => ({ filled: a.filled + (m.filled ?? 0), total: a.total + (m.total ?? 0) }), { filled: 0, total: 0 });

    const jumpTo = (id: string, key: string) => {
        setOpenSections(prev => ({ ...prev, [key]: true }));
        requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    };
    const setAll = (open: boolean) => setOpenSections(Object.fromEntries(menu.map(m => [m.key, open])));

    const renderGroupBody = (group: any) => {
        const isLegacy = (f: any) => f.key && LEGACY_KEYS.has(f.key);
        const fields = (group.fields as any[]).filter(f => !isLegacy(f));
        const legacy = (group.fields as any[]).filter(f => isLegacy(f) && !f.hidden);
        const columns = buildSubColumns(fields);
        const flat = fields.filter(f => !f.subGroup && !(f.subHeader && f.column));
        const colGrid = narrow ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3';

        const flatRendered = flat.map((f, i) => renderField(f, i, false)).filter(Boolean);
        const colsRendered = columns
            .map(col => ({ ...col, rendered: col.fields.map((f, i) => renderField(f, i, true)).filter(Boolean) }))
            .filter(col => col.rendered.length > 0);
        const legacyRendered = legacy.map((f, i) => renderField(f, i, false)).filter(Boolean);

        if (!flatRendered.length && !colsRendered.length && !legacyRendered.length) {
            return <p className="text-ds-label font-normal text-fg-muted">Everything here is filled in.</p>;
        }

        return (
            <div className="space-y-6">
                {flatRendered.length > 0 && <div className="grid grid-cols-1 md:grid-cols-12 gap-x-5 gap-y-4">{flatRendered}</div>}
                {colsRendered.length > 0 && (
                    <div className={`grid ${colGrid} gap-x-8 gap-y-6`}>
                        {colsRendered.map(col => (
                            <div key={col.title}>
                                <p className="text-ds-label font-semibold text-fg border-b border-line pb-1.5 mb-3">{col.title}</p>
                                <div className="space-y-4">{col.rendered}</div>
                            </div>
                        ))}
                    </div>
                )}
                {legacyRendered.length > 0 && (
                    <details className="border-t border-line pt-3">
                        <summary className="cursor-pointer text-ds-caption text-fg-muted hover:text-fg">
                            Old imported text ({legacyRendered.length}). Kept as a fallback, fill the fields above instead.
                        </summary>
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-x-5 gap-y-4 mt-3">{legacyRendered}</div>
                    </details>
                )}
            </div>
        );
    };

    const toolbar = (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mb-3">
            {narrow && (
                <select aria-label="Jump to section" className={`${adminInputClass} w-auto min-w-[200px]`} value=""
                    onChange={(e) => { const m = menu.find(x => x.id === e.target.value); if (m) jumpTo(m.id, m.key); }}>
                    <option value="">Jump to section</option>
                    {menu.map(m => <option key={m.id} value={m.id}>{m.title}{typeof m.total === 'number' ? ` (${m.filled}/${m.total})` : ''}</option>)}
                </select>
            )}
            <label className="inline-flex items-center gap-2 cursor-pointer text-ds-label font-normal text-fg-secondary">
                <input type="checkbox" checked={onlyEmpty} onChange={() => setOnlyEmpty(v => !v)} className="w-4 h-4 accent-violet-500" />
                Only empty fields
            </label>
            <span className="ml-auto flex gap-3 text-ds-label font-normal">
                <button type="button" onClick={() => setAll(true)} className="text-fg-secondary hover:text-fg">Open all</button>
                <button type="button" onClick={() => setAll(false)} className="text-fg-secondary hover:text-fg">Close all</button>
            </span>
        </div>
    );

    return (
        <form autoComplete="off" data-form-type="other" onSubmit={(e) => { e.preventDefault(); if (!autosave) void persist(); }}
            className={narrow ? '' : 'lg:grid lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-6'}>
            {!narrow && (
                <nav aria-label="Spec sections" className="hidden lg:block">
                    <div className="sticky top-4 border border-line bg-surface-card">
                        <p className="px-3 py-2 border-b border-line text-ds-caption text-fg-muted flex justify-between">
                            <span>Sections</span><Counter filled={totals.filled} total={totals.total} />
                        </p>
                        <ul>
                            {menu.map(m => (
                                <li key={m.id}>
                                    <button type="button" onClick={() => jumpTo(m.id, m.key)}
                                        className="w-full flex items-center justify-between gap-2 px-3 h-9 text-left text-ds-label font-normal text-fg-secondary hover:bg-surface-raised hover:text-fg">
                                        <span className="truncate">{m.title}</span>
                                        {typeof m.total === 'number' && <Counter filled={m.filled ?? 0} total={m.total} />}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </div>
                </nav>
            )}

            <div className="min-w-0">
                {!isEditMode && (
                    <div className="border border-line bg-surface-card p-4 md:p-5 mb-3 grid grid-cols-1 md:grid-cols-2 gap-4">
                        {!preSelectedConsoleId && (
                            <div>
                                <label className={adminLabelClass} htmlFor="variant-console">Console</label>
                                <select id="variant-console" className={`${adminInputClass} ${errorBorder(fieldErrors.console_id)}`}
                                    value={formData.console_id || ''} onChange={(e) => handleInputChange('console_id', e.target.value)} required>
                                    <option value="">Pick a console</option>
                                    {consoleList.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                </select>
                            </div>
                        )}
                        {existingVariants.length > 0 && (
                            <div>
                                <label className={adminLabelClass} htmlFor="variant-template">Start from an existing variant</label>
                                <select id="variant-template" className={adminInputClass} value={selectedTemplate}
                                    onChange={(e) => handleTemplateSelect(e.target.value)}>
                                    <option value="">Start blank</option>
                                    {existingVariants.map(v => <option key={v.id} value={v.id}>{v.variant_name}{v.is_default ? ' (default)' : ''}</option>)}
                                </select>
                                <p className={adminNoteClass}>Copies every spec and the emulation grades. Name and slug stay blank.</p>
                            </div>
                        )}
                    </div>
                )}

                {toolbar}

                {groups.map(group => {
                    const c = groupCount(group);
                    const hasError = group.fields.some((f: any) => f.key && fieldErrors[f.key as keyof typeof fieldErrors]);
                    return (
                        <EditorSection
                            key={group.title}
                            id={sectionId(group.title)}
                            title={sectionTitle(group.title)}
                            hint={hasError ? 'Has an error' : undefined}
                            filled={c.filled}
                            total={c.total}
                            open={!!openSections[group.title] || hasError}
                            onToggle={() => toggleSection(group.title)}
                        >
                            {renderGroupBody(group)}
                        </EditorSection>
                    );
                })}

                {showEmulation && (
                    <EditorSection id="vs-emulation" title="Emulation" hint="Grades per system, saved as you pick"
                        open={!!openSections.__emulation} onToggle={() => toggleSection('__emulation')}>
                        <EmulationForm variantId={initialData!.id} onStatus={onStatus} narrow={narrow} />
                    </EditorSection>
                )}

                {!isEditMode && (
                    <div className="flex flex-wrap items-center gap-3 pt-3">
                        <button type="submit" className={mainBtn} disabled={loading}>{loading ? 'Creating…' : 'Create variant'}</button>
                        <span className={adminNoteClass}>Emulation grades can be set once the variant exists.</span>
                    </div>
                )}
                {isEditMode && !autosave && (
                    <div className="flex flex-wrap items-center gap-3 pt-3">
                        <button type="submit" className={mainBtn} disabled={loading}>{loading ? 'Saving…' : 'Save variant'}</button>
                    </div>
                )}
            </div>
        </form>
    );
};
