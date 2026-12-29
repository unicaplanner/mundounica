"use server";

import { redirect } from "next/navigation";
import { ehAdmin } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";

export async function login(formData: FormData) {
  const supabase = await createClient();

  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error || !ehAdmin(data.user)) {
    if (!error) await supabase.auth.signOut();
    redirect("/login?error=1");
  }

  redirect("/");
}
