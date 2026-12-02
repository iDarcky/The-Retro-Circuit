/**
 * import-consoles.ts — bulk-add consoles from a JSON file.
 *
 * WHY: the admin UI creates exactly one console at a time (ConsoleForm → VariantForm),
 * which is painful for adding many devices. This script takes a list and creates the
 * console + its variants + emulation profile in one pass.
 *
 * USAGE:
 *   npx tsx scripts/import-consoles.ts path/to/consoles.json [--dry-run]
 *
 * Requires SUPABASE_SERVICE_ROLE_KEY (writes bypass RLS) and NEXT_PUBLIC_SUPABASE_URL
 * in .env.local. ALWAYS back up the database before a real (non-dry) run.
 *
 * INPUT FORMAT — an array of objects. Only `name` and `manufacturer` are required;
 * every other field is optional and simply skipped when absent:
 *
 * [
 *   {
 *     "name": "RG 40XX H",
 *     "manufacturer": "Anbernic",          // matched by name or slug (must already exist)
 *     "slug": "anbernic-rg-40xxh",         // optional; derived from manufacturer + name
 *     "form_factor": "horizontal",
 *     "device_category": "emulation",
 *     "description": "...",
 *     "image_url": "https://...",
 *     "status": "draft",                   // default draft — review before publishing
 *     "variants": [
 *       {
 *         "variant_name": "Base",
 *         "is_default": true,
 *         "price_launch_usd": 85,
 *         "release_date": "2024-07-01",
 *         "os": "Android 13",
 *         "os_family": "android",          // structured fields supported
 *         "soc": "Unisoc T820",
 *         "amazon_asin": "B0XXXXXXX",
 *         "emulation": { "ps1_state": "Perfect", "psp_state": "Great" }
 *       }
 *     ]
 *   }
 * ]
 */

import 'dotenv/config';
import { promises as fs } from 'fs';
import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local');
  process.exit(1);
}

const supabase = createClient(url, serviceKey, { auth: { persistSession: false } });

const slugify = (s: string) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');

interface InputVariant {
  variant_name?: string;
  is_default?: boolean;
  emulation?: Record<string, string>;
  /** Buttons and controls — these belong on variant_input_profile, not console_variants. */
  input_profile?: Record<string, unknown>;
  [key: string]: unknown;
}

interface InputLink {
  kind: string;
  url: string;
  label?: string;
  sort_order?: number;
}

interface InputConsole {
  name: string;
  manufacturer: string;
  slug?: string;
  variants?: InputVariant[];
  links?: InputLink[];
  [key: string]: unknown;
}

/** Insert a console's review and vendor links. Replaces any existing set. */
async function writeLinks(supabase: any, consoleId: string, links: InputLink[], slug: string) {
  if (!links.length) return;
  await supabase.from('console_links').delete().eq('console_id', consoleId);
  const { error } = await supabase
    .from('console_links')
    .insert(links.map((l) => ({ ...l, console_id: consoleId })));
  if (error) console.error(`  ! links failed for ${slug}: ${error.message}`);
}

/* Columns dropped in the Dec 2026 field cleanup. The converter still emits some of them;
 * they are skipped here so an import doesn't fail on a column that no longer exists. */
const DROPPED_VARIANT = ['price_avg_usd', 'os', 'soc', 'soc_gen', 'gpu_driver', 'benchmark_score', 'performance_grade',
  'charging_tech', 'cooling_solution', 'biometrics', 'gpu_compute_units'];
const DROPPED_EMULATION = ['summary_text', 'source', 'last_verified'];
const without = (o: Record<string, any>, keys: string[]) => Object.fromEntries(Object.entries(o).filter(([k]) => !keys.includes(k)));

/** Insert a console's variants, their emulation profiles and their input profiles. */
async function writeVariants(supabase: any, consoleId: string, variants: InputVariant[], slug: string) {
  for (const raw of variants) {
    const v: any = { ...raw };
    if (v.price_avg_usd && !v.price_launch_usd) v.price_launch_usd = v.price_avg_usd;
    const { emulation: emuRaw, input_profile, ...rest } = v;
    const variantFields = without(rest, DROPPED_VARIANT);
    const emulation = emuRaw ? without(emuRaw, DROPPED_EMULATION) : emuRaw;
    const { data: newVariant, error: vErr } = await supabase
      .from('console_variants')
      .insert([{ ...variantFields, console_id: consoleId }])
      .select('id')
      .single();

    if (vErr || !newVariant) {
      console.error(`  ! variant failed for ${slug}: ${vErr?.message}`);
      continue;
    }

    if (input_profile && Object.keys(input_profile).length) {
      // Same trigger story as emulation_profiles — the row already exists.
      const { error: iErr } = await supabase
        .from('variant_input_profile')
        .upsert({ ...input_profile, variant_id: newVariant.id }, { onConflict: 'variant_id' });
      if (iErr) console.error(`  ! input profile failed for ${slug}: ${iErr.message}`);
    }

    if (emulation && Object.keys(emulation).length) {
      // A DB trigger already created the profile row for this variant, so upsert on
      // variant_id rather than insert.
      const { error: eErr } = await supabase
        .from('emulation_profiles')
        .upsert({ ...emulation, variant_id: newVariant.id }, { onConflict: 'variant_id' });
      if (eErr) console.error(`  ! emulation profile failed for ${slug}: ${eErr.message}`);
    }
  }
}

async function main() {
  const [, , file, ...flags] = process.argv;
  const dryRun = flags.includes('--dry-run');

  if (!file) {
    console.error('Usage: npx tsx scripts/import-consoles.ts <file.json> [--dry-run]');
    process.exit(1);
  }

  const raw = await fs.readFile(file, 'utf8');
  const items: InputConsole[] = JSON.parse(raw);
  if (!Array.isArray(items)) throw new Error('Input must be a JSON array of consoles.');

  // Resolve manufacturers up front so a typo fails fast, before anything is written.
  const { data: manufacturers, error: mErr } = await supabase.from('manufacturer').select('id, name, slug');
  if (mErr) throw new Error(`Could not load manufacturers: ${mErr.message}`);

  const findManufacturer = (needle: string) => {
    const n = needle.toLowerCase().trim();
    return (manufacturers || []).find(
      (m: any) => m.name?.toLowerCase() === n || m.slug?.toLowerCase() === n
    );
  };

  const problems: string[] = [];
  items.forEach((item, i) => {
    if (!item.name) problems.push(`[${i}] missing "name"`);
    if (!item.manufacturer) problems.push(`[${i}] missing "manufacturer"`);
    else if (!findManufacturer(item.manufacturer))
      problems.push(`[${i}] unknown manufacturer "${item.manufacturer}" — create it first`);
  });

  if (problems.length) {
    console.error(`\nValidation failed (${problems.length}):`);
    problems.forEach((p) => console.error('  - ' + p));
    process.exit(1);
  }

  console.log(`${items.length} console(s) validated${dryRun ? ' — DRY RUN, nothing will be written' : ''}\n`);

  let created = 0;
  let skipped = 0;
  let backfilled = 0;

  for (const item of items) {
    const manufacturer = findManufacturer(item.manufacturer)!;
    const slug = item.slug || slugify(`${manufacturer.name} ${item.name}`);

    const { data: existing } = await supabase.from('consoles').select('id').eq('slug', slug).maybeSingle();
    if (existing) {
      // A console can exist while its variants do not — an interrupted run, or rows created
      // ahead of their specs. Skipping outright made the import unresumable and left the
      // console rendering an empty spec table, so backfill the variants instead.
      const { count } = await supabase
        .from('console_variants')
        .select('id', { count: 'exact', head: true })
        .eq('console_id', existing.id);

      if (count && count > 0) {
        console.log(`  = skip ${slug} (already complete)`);
        skipped++;
        continue;
      }

      if (dryRun) {
        console.log(`  ~ would backfill ${slug} (${(item.variants || []).length} variant(s))`);
        backfilled++;
        continue;
      }

      await writeVariants(supabase, existing.id, item.variants || [], slug);
      await writeLinks(supabase, existing.id, item.links || [], slug);
      console.log(`  ~ backfilled ${slug} (${(item.variants || []).length} variant(s))`);
      backfilled++;
      continue;
    }

    const { variants, links, manufacturer: _m, ...consoleFields } = item;
    const payload = {
      ...consoleFields,
      slug,
      manufacturer_id: manufacturer.id,
      // Default to draft so imported data is reviewed before going public.
      status: (consoleFields.status as string) || 'draft',
    };

    if (dryRun) {
      console.log(`  + would create ${slug} (${(variants || []).length} variant(s))`);
      created++;
      continue;
    }

    const { data: newConsole, error: cErr } = await supabase
      .from('consoles')
      .insert([payload])
      .select('id')
      .single();

    if (cErr || !newConsole) {
      console.error(`  ! failed ${slug}: ${cErr?.message}`);
      continue;
    }

    await writeVariants(supabase, newConsole.id, variants || [], slug);
    await writeLinks(supabase, newConsole.id, links || [], slug);

    console.log(`  + created ${slug} (${(variants || []).length} variant(s))`);
    created++;
  }

  console.log(`\nDone. ${created} created, ${backfilled} backfilled, ${skipped} skipped.`);
  if (!dryRun && (created > 0 || backfilled > 0)) {
    console.log('Imported consoles are in DRAFT — review in /admin/consoles, then publish.');
  }
}

main().catch((err) => {
  console.error('Import failed:', err);
  process.exit(1);
});
