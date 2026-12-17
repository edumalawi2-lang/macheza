"use client";

import { useState } from "react";
import { createPost } from "@/app/module-actions";
import { saveDeviceMedia } from "@/lib/local-media";

export default function PostComposer() {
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
        const key = `posts/${crypto.randomUUID()}-${media.name}`;
        await saveDeviceMedia(key, media);
        formData.set("media_key", key);
        formData.set("media_type", media.type);
      }
      await createPost(formData);
      form.reset();
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="auth-form" onSubmit={submit} encType="multipart/form-data">
      <div className="field"><label htmlFor="body">What is happening?</label><textarea id="body" name="body" rows="4" /></div>
      <div className="field"><label htmlFor="media">Photo or video</label><input id="media" name="media" type="file" accept="image/*,video/*" /></div>
      <div className="field"><label htmlFor="visibility">Visibility</label><select id="visibility" name="visibility"><option value="everyone">Everyone</option><option value="contacts">Contacts</option><option value="only_me">Only me</option></select></div>
      {error && <p className="media-vault-error">{error}</p>}
      <button className="btn" type="submit" disabled={saving}>{saving ? "Publishing..." : "Publish"}</button>
    </form>
  );
}
