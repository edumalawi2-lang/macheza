"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  createAdminClient,
  findAuthUserByUsername
} from "@/lib/supabase/admin";
import { signInSchema, signUpSchema } from "@/lib/validation";
import { getSupabaseConfigurationError } from "@/lib/supabase/config";

function errorRedirect(path, error) {
  const message =
    error instanceof Error
      ? error.message
      : "The request could not be completed.";
  redirect(`${path}?error=${encodeURIComponent(message)}`);
}

async function ensureProfile(user, fallback = {}) {
  const admin = createAdminClient();
  const { data: profile } = await admin
    .from("profiles")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();
  if (profile) return;

  const metadata = user.user_metadata || {};
  const username = fallback.username || metadata.username;
  const name = fallback.name || metadata.name;
  if (!username || !name) {
    throw new Error("Your account exists, but profile details are missing.");
  }

  const { error } = await admin.from("profiles").upsert({
    id: user.id,
    username,
    name
  });
  if (error) {
    throw new Error("Your account was created, but profile setup failed.");
  }
}

export async function signIn(formData) {
  let destination;
  try {
    const configurationError = getSupabaseConfigurationError();
    if (configurationError) throw new Error(configurationError);
    const input = signInSchema.parse({
      email: formData.get("email"),
      password: formData.get("password")
    });
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithPassword(input);
    if (error) throw new Error("Email or password is incorrect.");
    if (data.user) await ensureProfile(data.user);
    destination = "/messages";
  } catch (error) {
    errorRedirect("/login", error);
  }
  redirect(destination);
}

export async function signInOrCreate(formData) {
  let destination;
  try {
    const configurationError = getSupabaseConfigurationError();
    if (configurationError) throw new Error(configurationError);

    const username = String(formData.get("username") || "")
      .trim()
      .toLowerCase();
    const password = String(formData.get("password") || "");
    if (!/^[a-z0-9_]{3,32}$/.test(username)) {
      throw new Error("Enter a valid username.");
    }
    if (password.length < 6) {
      throw new Error("Use at least 6 characters for your password.");
    }

    const existingUser = await findAuthUserByUsername(username);
    const supabase = await createClient();

    if (existingUser) {
      if (!existingUser.email) {
        throw new Error("This account has no email address.");
      }
      const admin = createAdminClient();
      await admin.auth.admin.updateUserById(existingUser.id, {
        email_confirm: true
      });
      const { data, error } = await supabase.auth.signInWithPassword({
        email: existingUser.email,
        password
      });
      if (error) throw new Error("Username or password is incorrect.");
      if (data.user) await ensureProfile(data.user);
      destination = "/messages";
    } else {
      const admin = createAdminClient();
      const internalEmail = `mudzi-${crypto.randomUUID()}@mudzi.invalid`;
      const { data: created, error: createError } =
        await admin.auth.admin.createUser({
          email: internalEmail,
          password,
          email_confirm: true,
          user_metadata: { username, name: username }
        });
      if (createError || !created.user) {
        console.error(
          "Automatic account creation failed:",
          createError?.message
        );
        throw new Error("The account could not be created.");
      }

      await ensureProfile(created.user, {
        username,
        name: username
      });

      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: internalEmail,
        password
      });
      if (signInError) {
        throw new Error("Your account was created, but sign-in failed.");
      }
      destination = "/messages";
    }
  } catch (error) {
    errorRedirect("/login", error);
  }
  redirect(destination);
}

export async function signUp(formData) {
  let destination;
  try {
    const configurationError = getSupabaseConfigurationError();
    if (configurationError) throw new Error(configurationError);
    const input = signUpSchema.parse({
      email: formData.get("email"),
      password: formData.get("password"),
      username: formData.get("username"),
      name: formData.get("name")
    });
    const existingUser = await findAuthUserByUsername(input.username);
    if (existingUser) {
      throw new Error("That username is already in use.");
    }

    const admin = createAdminClient();
    const { data: created, error } = await admin.auth.admin.createUser({
      email: input.email,
      password: input.password,
      email_confirm: true,
      user_metadata: {
        username: input.username,
        name: input.name
      }
    });
    if (error || !created.user) {
      throw new Error("Account creation failed. Check your details.");
    }

    await ensureProfile(created.user, {
      username: input.username,
      name: input.name
    });

    const supabase = await createClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: input.email,
      password: input.password
    });
    if (signInError) {
      throw new Error("Your account was created, but sign-in failed.");
    }
    destination = "/messages";
  } catch (error) {
    errorRedirect("/register", error);
  }
  redirect(destination);
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/login");
}

export async function requestPasswordReset(formData) {
  let destination;
  try {
    const configurationError = getSupabaseConfigurationError();
    if (configurationError) throw new Error(configurationError);
    const email = String(formData.get("email") || "").trim();
    if (!email) throw new Error("Enter your email address.");
    const supabase = await createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/callback?next=/reset-password`
    });
    if (error) throw new Error("A reset email could not be sent.");
    destination = "/login?notice=Check your email for a password reset link.";
  } catch (error) {
    errorRedirect("/forgot-password", error);
  }
  redirect(destination);
}

export async function updatePassword(formData) {
  let destination;
  try {
    const configurationError = getSupabaseConfigurationError();
    if (configurationError) throw new Error(configurationError);
    const password = String(formData.get("password") || "");
    if (password.length < 6) throw new Error("Use at least 6 characters.");
    const supabase = await createClient();
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw new Error("The password could not be changed.");
    destination = "/messages";
  } catch (error) {
    errorRedirect("/reset-password", error);
  }
  redirect(destination);
}
