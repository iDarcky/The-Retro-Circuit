
export interface SearchResult {
  type: 'GAME' | 'CONSOLE' | 'FABRICATOR';
  id: string;
  slug: string;
  title: string;
  subtitle?: string;
  image?: string;
}

export interface ComparisonPoint {
  feature: string;
  consoleAValue: string;
  consoleBValue: string;
  winner: 'A' | 'B' | 'Tie';
  aScore?: number;
  bScore?: number;
}

export interface ComparisonResult {
  consoleA: string;
  consoleB: string;
  summary: string;
  points: ComparisonPoint[];
  consoleAImage?: string;
  consoleBImage?: string;
}

export interface UserProfile {
  id: string;
  username: string;
  role: 'user' | 'admin';
  avatar_id: string;
  updated_at?: string;
}

export interface ManufacturerProfile {
  name: string;
  founded: string;
  origin: string;
  ceo?: string;
  key_franchises: string[];
  description: string;
}

export interface Manufacturer {
  id: string;
  name: string;
  slug: string;
  description: string;
  country: string;
  founded_year: number;
  website?: string;
  key_franchises: string;
  image_url?: string;
  og_icon_url?: string;
  brand_color?: string;
  known_for?: string[];
  who_its_for?: string;
  tagline?: string | null;
}

export interface ConsoleFilterState {
  minYear: number;
  maxYear: number;
  generations: string[];
  form_factors: string[];
  manufacturer_id: string | null;
  panel_types: string[];
}

export interface ConsoleSpecs {
  id?: string;
  console_id?: string;
  [key: string]: any;
}

export interface EmulationProfile {
  id: string;
  variant_id: string;

  // Tier 1: Classic 2D
  nes_state?: string;
  snes_state?: string;
  master_system?: string;
  genesis_state?: string;
  gb_state?: string;
  gbc_state?: string;
  gba_state?: string;

  // Tier 2: Early 3D
  ps1_state?: string;
  n64_state?: string;
  saturn_state?: string;
  nds_state?: string;
  dreamcast_state?: string;

  // Tier 3: Advanced Handhelds
  psp_state?: string;
  x3ds_state: string;
  vita_state: string;

  // Tier 4: Classic Home
  ps2_state: string;
  gamecube_state: string;
  xbox?: string;

  // Tier 5: Modern & HD
  wii_state: string;
  wii_u?: string;
  ps3_state?: string;
  xbox_360?: string;
  switch_state: string;


  // Verification
}

// --- New Input Enums ---
export type RcButtonTech = 'membrane' | 'microswitch' | 'mechanical' | 'hall' | 'tmr' | 'potentiometer' | 'spring' | 'optical' | 'capacitive' | 'unknown';
export type RcDpadShape = 'cross' | 'disc' | 'segmented' | 'unknown';
export type RcPlacement = 'left' | 'right' | 'center' | 'top' | 'bottom' | 'unknown';
// RcFaceLayout removed
export type RcLabelScheme = 'nintendo' | 'xbox' | 'playstation' | 'generic' | 'unknown';
export type RcStickLayout = 'symmetric' | 'asymmetric' | 'centered' | 'unknown';
export type RcStickCap = 'concave' | 'convex' | 'flat' | 'domed' | 'textured' | 'unknown';
export type RcTriggerType = 'none' | 'digital' | 'analog' | 'unknown';
export type RcTriggerLayout = 'inline' | 'stacked' | 'shelf' | 'unknown';
// RcKeyboardType removed
export type RcSystemButtonSet = 'minimal' | 'standard' | 'extended' | 'unknown';
export type RcConfidence = 'confirmed' | 'inferred' | 'unknown';

export interface VariantInputProfile {
  variant_id: string;
  dpad_tech: RcButtonTech | null;
  dpad_shape: RcDpadShape | null;
  dpad_placement: RcPlacement | null;
  face_button_count: number | null; // check ((face_button_count = any (array[2, 4, 6])))
  face_button_tech: RcButtonTech | null;
  face_label_scheme: RcLabelScheme | null;
  stick_count: number | null; // check ((stick_count = any (array[0, 1, 2])))
  stick_tech: RcButtonTech | null;
  stick_layout: RcStickLayout | null;
  /** Where the sticks sit relative to the d-pad. Distinct from stick_layout (symmetry). */
  stick_placement: RcPlacement | null;
  stick_clicks: boolean | null;
  stick_cap: RcStickCap | null;
  bumper_tech: RcButtonTech | null;
  /** Digital vs analog bumpers — mirrors trigger_type. bumper_tech stays the build column. */
  bumper_type: RcTriggerType | null;
  trigger_tech: RcButtonTech | null;
  trigger_type: RcTriggerType | null;
  trigger_layout: RcTriggerLayout | null;
  back_button_count: number | null; // check ((back_button_count = any (array[0, 2, 4])))
  /** Motion sensing. Rumble is has_rumble; the two are unrelated hardware. */
  has_gyro: boolean | null;
  /** Vibration / force feedback. Backfilled from the free-text `haptics` column. */
  has_rumble: boolean | null;
  has_keyboard: boolean | null;
  // keyboard_type: RcKeyboardType | null; - Removed
  system_buttons_text: string | null;
  touchpad_count: number | null; // check ((touchpad_count = any (array[0, 1, 2])))
  touchpad_clickable: boolean | null;
  input_confidence: RcConfidence;
  input_notes: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface ConsoleVariant {
  id: string;
  amazon_asin?: string | null;
  /** What the ASIN's listing sells: a new unit, Amazon Renewed, or used. */
  amazon_condition?: 'new' | 'renewed' | 'used' | null;
  console_id: string;
  variant_name: string;
  slug?: string;
  is_default: boolean;
  release_date?: string | null;
  release_date_precision?: 'year' | 'month' | 'day' | null;
  model_no?: string;
  price_launch_usd?: number;
  image_url?: string;
  og_icon_url?: string;

  cpu_model?: string;
  cpu_architecture?: string;
  cpu_process_node?: string;
  cpu_cores?: number;
  cpu_threads?: number;
  cpu_clock_max_mhz?: number;
  cpu_clock_min_mhz?: number;

  gpu_model?: string;
  gpu_architecture?: string;
  gpu_cores?: number;
  gpu_clock_mhz?: number;
  gpu_teraflops?: number;

  /** Structured OS family for reliable filtering; `os` stays the display string. */
  os_family?: 'android' | 'linux' | 'steamos' | 'windows' | 'proprietary' | 'other' | null;
  /** Version portion only, e.g. "13" for Android 13. */
  os_version?: string | null;
  /** Full SoC/chipset name, e.g. "Snapdragon 8 Gen 2". */
  /** Structured architecture; cpu_architecture stays free-text detail. */
  cpu_arch?: 'arm64' | 'arm32' | 'x86_64' | 'other' | null;
  /** Vulkan version — key for Android emulator performance. */
  vulkan_support?: string | null;
  /** Synthetic benchmark (AnTuTu) for cross-chip ranking. */
  ram_mb?: number;
  ram_type?: string;
  ram_speed_mhz?: number;
  storage_gb?: number;
  storage_type?: string;
  storage_expandable?: boolean;

  screen_size_inch?: number;
  screen_resolution_x?: number;
  screen_resolution_y?: number;
  display_type?: string;
  display_tech?: string;
  refresh_rate_hz?: number;
  brightness_nits?: number;
  aspect_ratio?: string;
  ppi?: number;
  touchscreen?: boolean;

  microsd_type?: string | null;
  screen_lens?: string | null;
  sensors?: string | null;
  // Batch B — structured replacements for the imported free text.
  soc_vendor?: string | null;
  soc_name?: string | null;
  /** Link to the chips table; `chip` is the embedded row on public reads. */
  chip_id?: string | null;
  chip?: import('../chips/tier').Chip | import('../chips/tier').Chip[] | null;
  gpu_vendor?: string | null;
  gpu_name?: string | null;
  cpu_clusters?: CpuCluster[] | null;

  cooling_type?: 'passive' | 'active' | 'hybrid' | null;
  cooling_fan_count?: number | null;
  cooling_heatsink?: boolean | null;
  cooling_heatpipe?: boolean | null;
  cooling_vapor_chamber?: boolean | null;
  cooling_vents?: boolean | null;

  speaker_count?: number | null;
  speaker_config?: 'mono' | 'stereo' | 'surround' | null;
  speaker_placement?: 'front' | 'bottom' | 'rear' | 'top' | 'side' | 'front_side' | 'internal' | null;

  /** Every way it charges, e.g. ['usb_c', 'barrel_dc']. */
  charge_port?: ChargePort[] | null;
  charge_port_count?: number | null;
  charge_port_position?: 'top' | 'bottom' | 'side' | 'back' | 'multiple' | null;

  expansion_slot_count?: number | null;
  /** Every card or drive slot kind, e.g. ['microsd', 'mini_ssd']. */
  expansion_card_type?: ExpansionCard[] | null;
  expansion_speed_class?: string | null;

  lens_material?: 'tempered_glass' | 'gorilla_glass' | 'plastic' | 'none' | null;
  lens_laminated?: boolean | null;

  second_screen_display_type?: string | null;
  second_screen_tech?: string | null;
  second_screen_lens?: string | null;

  second_screen_size?: number;
  second_screen_resolution_x?: number;
  second_screen_resolution_y?: number;
  second_screen_touch?: boolean;
  second_screen_ppi?: number;
  second_screen_aspect_ratio?: string;
  second_screen_refresh_rate?: number;
  second_screen_nits?: number;

  battery_capacity_mah?: number;
  battery_capacity_wh?: number;
  battery_type?: string;
  charging_speed_w?: number;
  tdp_wattage?: number | null;
  weight_g?: number;
  body_material?: string;
  available_colors?: string;

  audio_speakers?: string;
  audio_tech?: string;
  has_headphone_jack?: boolean;
  has_microphone?: boolean;
  camera_specs?: string;
  has_fingerprint?: boolean | null;

  ports?: string;
  bluetooth_specs?: string;
  wifi_specs?: string;
  other_connectivity?: string;
  cellular_connectivity?: string;
  video_out?: string | null;
  haptics?: string;

  // Deprecated Fields Removed:
  // input_layout, other_buttons, dpad_mechanism, dpad_shape,
  // thumbstick_mechanism, thumbstick_layout, thumbstick_cap, has_stick_clicks,
  // shoulder_layout, bumper_mechanism, trigger_mechanism, action_button_mechanism,
  // has_back_buttons, has_keyboard (moved to profile), gyro (moved to profile as has_gyro)

  width_mm?: number;
  height_mm?: number;
  depth_mm?: number;
  depth_max_mm?: number | null;
  color_tags?: string[] | null;
  ui_skin?: string;

  // Added Aug 2026 after a hand pass over the catalogue found these unrepresentable.
  /** Every position a charge port appears in. Supersedes charge_port_position. */
  charge_port_positions?: string[] | null;
  /** Base internal storage in MB. storage_gb cannot hold 512 MB or 2 TB. */
  storage_mb?: number | null;
  headphone_jack_position?: 'top' | 'bottom' | 'left' | 'right' | 'back' | null;
  /** Base GPU clock. gpu_clock_mhz is the max / boost figure. */
  gpu_clock_min_mhz?: number | null;
  /** Removable battery pack, as on the Miyoo Mini. Null means nobody has checked. */
  battery_swappable?: boolean | null;
  /** Second bootable OS where the device ships or officially supports dual boot. */
  os_secondary_family?: 'android' | 'linux' | 'steamos' | 'windows' | 'proprietary' | 'other' | null;
  os_secondary_version?: string | null;

  emulation_profile?: EmulationProfile | null;
  variant_input_profile?: VariantInputProfile | null;
}

export type ContentStatus = 'draft' | 'review' | 'published' | 'archived';

/** Editorial state of the console page vs. the device's own lifecycle — the two differ:
 *  a `published` page can describe an `upcoming` device. */
/** One big/little core cluster. `uarch_year` is the architecture's release year:
 *  clock speed only compares meaningfully within a generation. */
export interface CpuCluster {
  count?: number | null;
  core?: string | null;
  clock_mhz?: number | null;
  uarch_year?: number | null;
}

export type ReleaseStatus = 'released' | 'upcoming' | 'rumoured' | 'discontinued';

export type ConsoleLinkKind = 'video_review' | 'written_review' | 'vendor' | 'official' | 'other';

/**
 * An outbound link for a console — a review, or a place to buy it.
 *
 * `url` is stored RAW and carries no affiliate tag. Anything rendering a `vendor` link
 * that points at Amazon must route it through `getBuyUrl` in lib/affiliate.ts, or the
 * click earns nothing.
 */
export interface ConsoleLink {
  id: string;
  console_id: string;
  kind: ConsoleLinkKind;
  url: string;
  label: string | null;
  sort_order: number | null;
  /* Nothing imported is published by default. The 1,332 rows that arrived with the
   * spreadsheet were never chosen by anyone, so a link renders only once it has been
   * greenlit in /admin/revenue. */
  approved?: boolean;
}

export interface ConsoleDetails {
  id: string;
  manufacturer_id: string;
  name: string;
  slug: string;
  links?: ConsoleLink[];
  description?: string;
  image_url?: string;
  og_icon_url?: string;
  form_factor?: string;
  manufacturer?: Manufacturer;
  variants?: ConsoleVariant[];
  specs?: ConsoleSpecs | Partial<ConsoleVariant>;

  generation?: string;

  device_category: 'emulation' | 'pc_gaming' | 'fpga' | 'legacy';
  has_cartridge_slot: boolean;
  supported_cartridge_types: string | null;
  chassis_features: string | null;

  setup_ease_score?: number | null;
  community_score?: number | null;

  status?: ContentStatus;
  /** Where the device is in its life: shipping, announced, rumoured, or dead. */
  release_status?: ReleaseStatus | null;
  is_featured?: boolean;
  /** Saved copy of the maker's own product page (Wayback Machine), for when the real one is gone. */
  archived_official_url?: string | null;
  /** The maker's current product page for this console. Shown under Links. */
  official_url?: string | null;
  /** Owner's mark: Amazon doesn't sell it (admin report only). */
  not_on_amazon?: boolean | null;
  /** Owner's mark: AliExpress doesn't sell it (admin report only). */
  not_on_aliexpress?: boolean | null;
}

export interface Release {
  id: string;
  version: string;
  title?: string;
  description?: string;
  release_date: string;
  is_published: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface RoadmapFeature {
  id: string;
  title: string;
  description: string;
  status: 'planned' | 'in-progress' | 'completed';
  category: string;
  priority: 'critical' | 'must-have' | 'nice-to-have';
  target_date?: string | null;
  release_id?: string | null;
  created_at?: string;
  updated_at?: string;
}

export type ChargePort = 'usb_c' | 'barrel_dc' | 'micro_usb' | 'mini_usb' | 'proprietary' | 'none';
export type ExpansionCard = 'microsd' | 'sd' | 'mini_ssd' | 'm2_2230' | 'm2_2242' | 'cfexpress' | 'memory_stick' | 'external_ssd' | 'proprietary';
