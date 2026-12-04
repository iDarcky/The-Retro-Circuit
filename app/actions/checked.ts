"use server";

/**
 * The "checked by hand" mark (owner, 2026-12-01): an admin ticks a console or a brand
 * once they have gone through its data themselves. Internal only, nothing public reads
 * it. checked_at = when, checked_by = which admin; both null means not checked.
 */

import { revalidatePath } from "next/cache";
import { createClient } from "../../lib/supabase/server";

export type CheckedKind = "console" | "brand";

export async function setChecked(kind: CheckedKind, id: string, checked: boolean): Promise<{ ok: boolean; checked_at: string | null; message?: string }> {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { ok: false, checked_at: null, message: "Not signed in." };
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
    if (profile?.role !== "admin") return { ok: false, checked_at: null, message: "Admins only." };

    const table = kind === "console" ? "consoles" : "manufacturer";
    const checked_at = checked ? new Date().toISOString() : null;
    const { data: row, error } = await supabase
        .from(table)
        .update({ checked_at, checked_by: checked ? user.id : null })
        .eq("id", id)
        .select("slug")
        .maybeSingle();
    if (error) return { ok: false, checked_at: null, message: error.message };
    // The console page shows Bit's "checked by hand" note, and public pages are static.
    if (kind === "console" && row?.slug) revalidatePath(`/consoles/${row.slug}`);

    revalidatePath(kind === "console" ? "/admin/consoles" : "/admin/fabricators");
    return { ok: true, checked_at };
}
