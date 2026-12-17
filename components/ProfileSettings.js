"use client";

import { useState } from "react";
import { updateProfile } from "@/app/module-actions";
import { saveDeviceMedia } from "@/lib/local-media";
import DeviceMedia from "@/components/DeviceMedia";

export default function ProfileSettings({ profile }) {
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setSaving(true);
    const form = event.currentTarget;
    const formData = new FormData(form);
    const avatar = formData.get("avatar");
    formData.delete("avatar");
    try {
      if (avatar && typeof avatar !== "string" && avatar.size > 0) {
        if (!avatar.type.startsWith("image/")) throw new Error("Choose an image file");
        if (avatar.size > 5 * 1024 * 1024) throw new Error("Profile image must be under 5 MB");
        const extension = avatar.name.split(".").pop()?.toLowerCase() || "jpg";
        const key = `profiles/${profile.id}/avatar.${extension}`;
        await saveDeviceMedia(key, avatar);
        formData.set("avatar_key", key);
      }
      await updateProfile(formData);
      form.reset();
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="auth-form" onSubmit={submit} encType="multipart/form-data">
      <div className="avatar-upload">
        {profile?.avatar_url
          ? <DeviceMedia src={profile.avatar_url} storageKey={profile.avatar_url} alt="Current profile" />
          : <div className="avatar">{profile?.name?.slice(0, 1)?.toUpperCase() || "M"}</div>}
        <div className="field">
          <label htmlFor="avatar">Profile image</label>
          <input id="avatar" name="avatar" type="file" accept="image/jpeg,image/png,image/webp" />
          <small>JPG, PNG, or WebP · up to 5 MB</small>
        </div>
      </div>
      <div className="field"><label htmlFor="name">Display name</label><input id="name" name="name" defaultValue={profile?.name} required /></div>
      <div className="field"><label htmlFor="status">Status</label><input id="status" name="status" defaultValue={profile?.status || ""} /></div>
      <div className="field"><label htmlFor="theme">Theme</label><select id="theme" name="theme" defaultValue={profile?.theme || "system"}><option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option></select></div>
      <div className="field"><label htmlFor="font_family">Font</label><select id="font_family" name="font_family" defaultValue={profile?.font_family || "system"}><option value="system">System</option><option value="sans">Sans</option><option value="serif">Serif</option></select></div>
      {error && <p className="media-vault-error">{error}</p>}
      <button className="btn" type="submit" disabled={saving}>{saving ? "Saving..." : "Save profile"}</button>
    </form>
  );
}
