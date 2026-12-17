"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient, findAuthUserByUsername } from "@/lib/supabase/admin";
import { signInSchema, signUpSchema } from "@/lib/validation";

export async function signIn(formData) {
  const input = signInSchema.parse({
    username: formData.get("username"),
    password: formData.get("password")
  });
  const authUser = await findAuthUserByUsername(input.username);
  if (!authUser?.email) throw new Error("Username or password is incorrect");
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: authUser.email,
    password: input.password
  });
  if (error) throw new Error("Username or password is incorrect");
  redirect("/messages");
}

export async function signUp(formData) {
  const input = signUpSchema.parse({
    password: formData.get("password"),
    username: formData.get("username"),
    email: formData.get("email") || ""
  });
  const existingUser = await findAuthUserByUsername(input.username);
  if (existingUser) throw new Error("That username is already in use");

  const admin = createAdminClient();
  const accountEmail = input.email ||
    `mudzi-${crypto.randomUUID()}@mudzi.invalid`;
  const { data, error } = await admin.auth.admin.createUser({
    email: accountEmail,
    password: input.password,
    email_confirm: true,
    user_metadata: {
      username: input.username,
      name: input.username
    }
  });
  if (error || !data.user) throw new Error(error?.message || "Account creation failed");

  const { error: profileError } = await admin.from("profiles").upsert({
    id: data.user.id,
    username: input.username,
    name: input.username
  });
  if (profileError) throw new Error("Account was created, but profile setup failed");

  const supabase = await createClient();
  const { error: signInError } = await supabase.auth.signInWithPassword({
    email: accountEmail,
    password: input.password,
  });
  if (signInError) throw new Error("Account was created, but sign-in failed");
  redirect("/messages");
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
