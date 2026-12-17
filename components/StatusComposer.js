"use client";

import { useState } from "react";
import { createStatus } from "@/app/module-actions";
import { saveDeviceMedia } from "@/lib/local-media";

export default function StatusComposer() {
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
    <form className="auth-form" onSubmit={submit} encType="multipart/form-data">
      <div className="field"><label htmlFor="body">Status message</label><textarea id="body" name="body" rows="3" /></div>
      <div className="field"><label htmlFor="media">Photo or video</label><input id="media" name="media" type="file" accept="image/*,video/*" /></div>
      {error && <p className="media-vault-error">{error}</p>}
      <button className="btn" type="submit" disabled={saving}>{saving ? "Adding..." : "Add status"}</button>
    </form>
  );
}
