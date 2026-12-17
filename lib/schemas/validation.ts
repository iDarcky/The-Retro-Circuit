
import { z } from 'zod';

// Zod 4 skips a missing key for z.any(), so this is a preprocess: a missing field still
// becomes '' exactly as it did under Zod 3. The helpers below drop `.optional()` for the
// same reason: a missing key still comes out as null rather than vanishing.
const safeString = z.preprocess(
  (val) => (val === null || val === undefined ? '' : String(val)),
  z.string()
);

/**
 * Postgres enum columns reject '' — only a real label or NULL is valid. safeString
 * coerces empty input to '', which made every save fail once an enum field was left
 * blank, so enum-backed fields use this instead.
 */
const safeEnum = <T extends readonly [string, ...string[]]>(values: T) =>
  z.preprocess(
    (val) => (val === '' || val === null || val === undefined ? null : val),
    z.enum(values).nullable()
  );

/** A pick-several field: keeps only known values, and an empty pick is null. A lone string
 *  (rows saved before the field became a list) is read as a one-item list. */
const safeEnumArray = <T extends readonly [string, ...string[]]>(values: T) =>
  z.preprocess((val) => {
    const list = Array.isArray(val) ? val : val === '' || val == null ? [] : [val];
    const out = Array.from(new Set(list.map(String).filter((v) => (values as readonly string[]).includes(v))));
    return out.length ? out : null;
  }, z.array(z.enum(values)).nullable());

const safeNumber = z.preprocess((val) => {
  if (val === '' || val === null || val === undefined) return undefined;
  const n = Number(val);
  return isNaN(n) ? undefined : n;
}, z.number().optional());

const safeBoolean = z.preprocess((val) => val === true || val === 'true', z.boolean().default(false));

/**
 * Boolean that can be genuinely unknown.
 *
 * safeBoolean coerces anything that is not true to `false`, so every save of a variant
 * rewrites "nobody has checked" as "this device does not have it". That is fine for a
 * checkbox nobody leaves ambiguous and wrong for hardware facts we are still collecting,
 * so those use this and render as a three-way select rather than a checkbox.
 */
const safeTriBoolean = z.preprocess((val) => {
  if (val === '' || val === null || val === undefined || val === 'unknown') return null;
  if (val === true || val === 'true') return true;
  if (val === false || val === 'false') return false;
  return null;
}, z.boolean().nullable());

/** Postgres text[] from the multi-select. Empty selection stores NULL, not []. */
const safeStringArray = z.preprocess((val) => {
  if (!Array.isArray(val)) return val === '' || val == null ? null : [String(val)];
  const out = val.map(String).filter(Boolean);
  return out.length ? out : null;
}, z.array(z.string()).nullable());

export const ManufacturerSchema = z.object({
  id: z.string().optional(),
  name: safeString,
  slug: safeString,
  description: safeString,
  country: safeString,
  founded_year: safeNumber,
  website: safeString,
  key_franchises: safeString,
  image_url: safeString,
  brand_color: safeString,
  tagline: safeString.refine((v) => v.length <= 120, 'Keep the tagline under 120 characters').optional(),
  known_for: z.array(z.string()).optional(),
  who_its_for: safeString.optional(),
});

export const ConsoleSchema = z.object({
  manufacturer_id: safeString,
  name: safeString,
  slug: safeString,
  description: safeString,
  image_url: safeString,
  form_factor: safeString,

  // Feature Flags & Config
  device_category: safeString,
  chassis_features: safeString,
  has_cartridge_slot: safeBoolean,
  supported_cartridge_types: safeString,

  // New Finder Traits
  setup_ease_score: safeNumber,
  community_score: safeNumber,

  // Status
  status: safeString,
  // Postgres enum — safeEnum, not safeString, so a blank select does not reject the save.
  release_status: safeEnum(['released', 'upcoming', 'rumoured', 'discontinued']),
  is_featured: safeBoolean,
  archived_official_url: safeString,
  official_url: safeString,
  not_on_amazon: safeBoolean,
  not_on_aliexpress: safeBoolean,
});

// Every column below except the counts, booleans and free text is a Postgres enum, so all
// of them need safeEnum for the same reason cpu_arch did — leaving one blank in the admin
// otherwise submits '' and the whole save is rejected.
const BUTTON_TECH = ['membrane', 'microswitch', 'mechanical', 'hall', 'tmr', 'potentiometer', 'spring', 'optical', 'capacitive', 'unknown'] as const;
const PLACEMENT = ['left', 'right', 'center', 'top', 'bottom', 'unknown'] as const;
const TRIGGER_TYPE = ['none', 'digital', 'analog', 'unknown'] as const;

export const VariantInputProfileSchema = z.object({
  dpad_tech: safeEnum(BUTTON_TECH),
  dpad_shape: safeEnum(['cross', 'disc', 'segmented', 'unknown']),
  dpad_placement: safeEnum(PLACEMENT),
  face_button_count: safeNumber,
  face_button_tech: safeEnum(BUTTON_TECH),
  face_label_scheme: safeEnum(['nintendo', 'xbox', 'playstation', 'generic', 'unknown']),
  stick_count: safeNumber,
  stick_tech: safeEnum(BUTTON_TECH),
  stick_layout: safeEnum(['symmetric', 'asymmetric', 'centered', 'unknown']),
  stick_placement: safeEnum(PLACEMENT),
  stick_clicks: safeBoolean,
  stick_cap: safeEnum(['concave', 'convex', 'flat', 'domed', 'textured', 'unknown']),
  bumper_tech: safeEnum(BUTTON_TECH),
  bumper_type: safeEnum(TRIGGER_TYPE),
  trigger_tech: safeEnum(BUTTON_TECH),
  trigger_type: safeEnum(TRIGGER_TYPE),
  trigger_layout: safeEnum(['inline', 'stacked', 'shelf', 'unknown']),
  back_button_count: safeNumber,
  has_gyro: safeTriBoolean,
  has_rumble: safeTriBoolean,
  has_keyboard: safeBoolean,
  // keyboard_type: safeString, - Removed
  system_buttons_text: safeString,
  touchpad_count: safeNumber,
  touchpad_clickable: safeBoolean,
  input_confidence: safeEnum(['confirmed', 'inferred', 'unknown']),
  input_notes: safeString,
});

// One entry per big/little core cluster, ordered fastest first. `uarch_year` is the
// architecture's release year — the only honest way to compare a 3 GHz old core against
// a 2 GHz new one, since clock alone says nothing across generations.
export const CpuClusterSchema = z.object({
  count: z.coerce.number().int().min(1).max(64).nullable().optional(),
  core: z.string().max(120).nullable().optional(),
  clock_mhz: z.coerce.number().int().min(1).max(10000).nullable().optional(),
  uarch_year: z.coerce.number().int().min(1990).max(2100).nullable().optional(),
});

export const ConsoleVariantSchema = z.object({
  id: z.string().optional(),
  console_id: safeString,
  variant_name: safeString,
  slug: safeString,
  is_default: safeBoolean,

  release_date: safeString.nullable(),
  release_date_precision: z.enum(['year', 'month', 'day']).nullable().optional(),
  model_no: safeString,
  price_launch_usd: safeNumber,
  amazon_asin: safeString.nullable().optional(),
  amazon_condition: z.enum(['new', 'renewed', 'used']).nullable().optional(),
  image_url: safeString,

  // Silicon
  cpu_model: safeString,
  cpu_architecture: safeString,
  cpu_process_node: safeString,
  cpu_cores: safeNumber,
  cpu_threads: safeNumber,
  cpu_clock_max_mhz: safeNumber,
  cpu_clock_min_mhz: safeNumber,

  gpu_model: safeString,
  gpu_architecture: safeString,
  gpu_cores: safeNumber,
  gpu_clock_mhz: safeNumber,
  gpu_clock_min_mhz: safeNumber,
  gpu_teraflops: safeNumber,

  os_family: safeEnum(['android', 'linux', 'steamos', 'windows', 'proprietary', 'other'] as const),
  os_version: safeString,
  os_secondary_family: safeEnum(['android', 'linux', 'steamos', 'windows', 'proprietary', 'other'] as const),
  os_secondary_version: safeString,
  cpu_arch: safeEnum(['arm64', 'arm32', 'x86_64', 'other'] as const),
  vulkan_support: safeString,

  // Memory
  ram_mb: safeNumber,
  ram_type: safeString,
  ram_speed_mhz: safeNumber,

  storage_mb: safeNumber,
  storage_type: safeString,
  storage_expandable: safeBoolean,
  microsd_type: safeString,

  // Display
  screen_size_inch: safeNumber,
  screen_resolution_x: safeNumber,
  screen_resolution_y: safeNumber,
  display_type: safeString,
  display_tech: safeString,
  refresh_rate_hz: safeNumber,
  brightness_nits: safeNumber,
  aspect_ratio: safeString,
  ppi: safeNumber,
  touchscreen: safeBoolean,
  screen_lens: safeString,

  second_screen_size: safeNumber,
  second_screen_resolution_x: safeNumber,
  second_screen_resolution_y: safeNumber,
  second_screen_touch: safeBoolean,
  second_screen_ppi: safeNumber,
  second_screen_aspect_ratio: safeString,
  second_screen_refresh_rate: safeNumber,
  second_screen_nits: safeNumber,

  // --- Batch B: structured replacements for the imported free text ----------
  soc_vendor: safeString,
  soc_name: safeString,
  // Link to the chips table (tier list, Dec 2026). Set by the admin chip picker.
  chip_id: z.string().uuid().nullable().optional(),
  gpu_vendor: safeString,
  gpu_name: safeString,
  cpu_clusters: CpuClusterSchema.array().nullable().optional(),

  cooling_type: safeEnum(['passive', 'active', 'hybrid'] as const),
  cooling_fan_count: safeNumber,
  cooling_heatsink: safeBoolean,
  cooling_heatpipe: safeBoolean,
  cooling_vapor_chamber: safeBoolean,
  cooling_vents: safeBoolean,

  speaker_count: safeNumber,
  speaker_config: safeEnum(['mono', 'stereo', 'surround'] as const),
  speaker_placement: safeEnum(['front', 'bottom', 'rear', 'top', 'side', 'front_side', 'internal'] as const),

  // Pick several: the OneXFly Apex charges over USB-C or a DC barrel plug.
  charge_port: safeEnumArray(['usb_c', 'barrel_dc', 'micro_usb', 'mini_usb', 'proprietary', 'none'] as const),
  charge_port_count: safeNumber,
  charge_port_position: safeEnum(['top', 'bottom', 'side', 'back', 'multiple'] as const),
  charge_port_positions: safeStringArray,

  expansion_slot_count: safeNumber,
  // Pick several: the AYANEO Next 2 takes a microSD card and an M.2 SSD, the OneXFly Apex
  // a microSD card and a mini SSD card.
  expansion_card_type: safeEnumArray(['microsd', 'sd', 'mini_ssd', 'm2_2230', 'm2_2242', 'cfexpress', 'memory_stick', 'external_ssd', 'proprietary'] as const),
  expansion_speed_class: safeString,

  lens_material: safeEnum(['tempered_glass', 'gorilla_glass', 'plastic', 'none'] as const),
  lens_laminated: safeBoolean,

  second_screen_display_type: safeString,
  second_screen_tech: safeString,
  second_screen_lens: safeString,
  second_screen_lens_laminated: safeBoolean,

  // Power & Chassis
  battery_capacity_mah: safeNumber,
  battery_capacity_wh: safeNumber,
  battery_type: safeString,
  battery_swappable: safeTriBoolean,
  charging_speed_w: safeNumber,
  tdp_wattage: safeNumber,
  weight_g: safeNumber,
  body_material: safeString,
  available_colors: safeString,

  // Audio & Misc
  audio_speakers: safeString,
  audio_tech: safeString,
  has_headphone_jack: safeBoolean,
  headphone_jack_position: safeEnum(['top', 'bottom', 'left', 'right', 'back'] as const),
  has_microphone: safeBoolean,
  camera_specs: safeString,
  has_fingerprint: safeTriBoolean,
  sensors: safeString,

  // IO & Connectivity
  ports: safeString,
  wifi_specs: safeString,
  bluetooth_specs: safeString,
  other_connectivity: safeString,
  cellular_connectivity: safeString,
  video_out: safeString,
  haptics: safeString,
  gyro: safeBoolean, // Legacy field, kept but usually unused

  // CONTROLS - REPLACED BY VARIANT INPUT PROFILE (below)
  // We remove the old fields to prevent Zod from stripping new ones if we merged,
  // but actually we merge them below.

  // Body
  width_mm: safeNumber,
  height_mm: safeNumber,
  depth_mm: safeNumber,
  depth_max_mm: safeNumber,
  color_tags: safeStringArray,
  ui_skin: safeString,
}).merge(VariantInputProfileSchema.partial()); // Merging the new schema allows the new keys to pass validation
