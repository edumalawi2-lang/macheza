"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signInSchema, signUpSchema } from "@/lib/validation";

export async function signIn(formData) {
  const input = signInSchema.parse({
    email: formData.get("email"),
    password: formData.get("password")
  });
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(input);
  if (error) throw new Error(error.message);
  redirect("/messages");
}

export async function signUp(formData) {
  const input = signUpSchema.parse({
    email: formData.get("email"),
    password: formData.get("password"),
    username: formData.get("username"),
    name: formData.get("name")
  });
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      data: { username: input.username, name: input.name }
    }
  });
  if (error) throw new Error(error.message);
  if (data.user) {
    await supabase.from("profiles").upsert({
      id: data.user.id,
      username: input.username,
      name: input.name
    });
  }
  redirect("/verify-email");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/login");
}

export async function requestPasswordReset(formData) {
  const email = String(formData.get("email") || "").trim();
  if (!email) throw new Error("Enter your email address");
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/callback?next=/reset-password`
  });
  if (error) throw new Error(error.message);
  redirect("/verify-email");
}

export async function updatePassword(formData) {
  const password = String(formData.get("password") || "");
  if (password.length < 6) throw new Error("Use at least 6 characters");
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw new Error(error.message);
  redirect("/messages");
}
