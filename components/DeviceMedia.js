"use client";

import { useEffect, useState } from "react";
import { getDeviceMedia, saveDeviceMedia } from "@/lib/local-media";

export default function DeviceMedia({ src, storageKey, kind = "image", alt = "", className = "" }) {
  const [resolvedSrc, setResolvedSrc] = useState(src);

  useEffect(() => {
    let active = true;
    let objectUrl = null;
    async function cacheMedia() {
      const cached = await getDeviceMedia(storageKey);
      if (cached) {
        objectUrl = URL.createObjectURL(cached);
        if (active) setResolvedSrc(objectUrl);
        return;
      }
      const response = await fetch(src);
      if (!response.ok) return;
      const blob = await response.blob();
      await saveDeviceMedia(storageKey, blob);
      objectUrl = URL.createObjectURL(blob);
      if (active) setResolvedSrc(objectUrl);
    }
    cacheMedia();
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [src, storageKey]);

  if (kind === "video") {
    return <video controls src={resolvedSrc} className={className} />;
  }
  return <img src={resolvedSrc} alt={alt} className={className} />;
}
