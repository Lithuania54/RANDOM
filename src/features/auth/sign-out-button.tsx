"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { createSupabaseBrowserClient } from "@/lib/supabase/client";

import styles from "./auth.module.css";

export function SignOutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");

  async function signOut() {
    setPending(true);
    setMessage("");
    const { error } = await createSupabaseBrowserClient().auth.signOut();
    if (error) {
      setMessage("Sign out could not be completed. Try again.");
      setPending(false);
      return;
    }
    router.replace("/explore");
    router.refresh();
  }

  return (
    <div>
      <button
        className={styles.secondaryAction}
        type="button"
        onClick={signOut}
        disabled={pending}
      >
        {pending ? "Signing out…" : "Sign out"}
      </button>
      <p className={styles.inlineStatus} role="status" aria-live="polite">
        {message}
      </p>
    </div>
  );
}
