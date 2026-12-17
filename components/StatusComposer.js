"use client";

import { useState } from "react";
import { createStatus } from "@/app/module-actions";
import { saveDeviceMedia } from "@/lib/local-media";
import DeviceMedia from "@/components/DeviceMedia";
import { Camera, Plus } from "lucide-react";

export default function StatusComposer({ profile }) {
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setSaving(true);
    const form = event.currentTarget;
    const formData = new FormData(form);
    const media = formData.get("media");
    formData.delete("media");
    try {
      if (media && typeof media !== "string" && media.size > 0) {
        const key = `status/${crypto.randomUUID()}-${media.name}`;
        await saveDeviceMedia(key, media);
        formData.set("media_key", key);
        formData.set("media_type", media.type);
      }
      await createStatus(formData);
      form.reset();
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="status-composer" onSubmit={submit} encType="multipart/form-data">
      <div className="status-my-row">
        <div className="status-my-avatar">
          {profile?.avatar_url
            ? <DeviceMedia src={profile.avatar_url} storageKey={profile.avatar_url} alt="" />
            : <span>{profile?.name?.slice(0, 1)?.toUpperCase() || "M"}</span>}
          <i><Plus size={14} /></i>
        </div>
        <div className="status-composer-copy">
          <strong>My status</strong>
          <div className="status-composer-input">
            <input name="body" placeholder="Add a text status" aria-label="Status message" />
            <button className="btn" type="submit" disabled={saving}>{saving ? "Adding..." : "Add"}</button>
          </div>
          <label className="status-photo-button" htmlFor="status-media">
            <Camera size={16} /> Add photo or video
          </label>
          <input id="status-media" name="media" type="file" accept="image/*,video/*" hidden />
        </div>
      </div>
      {error && <p className="media-vault-error">{error}</p>}
    </form>
  );
}
