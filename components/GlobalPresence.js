"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Keyboard, Wifi } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function GlobalPresence({ userId, name }) {
  const supabase = useMemo(() => createClient(), []);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, kind) => {
    setToast({ message, kind });
  }, []);

  useEffect(() => {
    const channel = supabase.channel("mudzi-global-presence");
    channel
      .on("presence", { event: "join" }, ({ joins }) => {
        const peer = Object.values(joins || {})
          .flat()
          .find((item) => item.user_id !== userId);
        if (peer) showToast(`${peer.name || "A contact"} is online`, "online");
      })
      .on("broadcast", { event: "typing" }, ({ payload }) => {
        if (payload.userId === userId) return;
        showToast(`${payload.name || "Someone"} is typing...`, "typing");
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await channel.track({
            user_id: userId,
            name,
            online_at: new Date().toISOString()
          });
        }
      });
    return () => {
      supabase.removeChannel(channel);
    };
  }, [name, showToast, supabase, userId]);

  if (!toast) return null;
  return (
    <div className={`global-toast ${toast.kind}`} role="status" aria-live="polite">
      {toast.kind === "typing" ? <Keyboard size={18} /> : <Wifi size={18} />}
      <span>{toast.message}</span>
    </div>
  );
}
