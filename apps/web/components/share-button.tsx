"use client";

import { useState } from "react";
import { Icon } from "./icon";

export function ShareButton({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        // The player closed the share sheet; fall through to copying the link.
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked: the address bar still has the link.
    }
  }

  return (
    <button
      type="button"
      className="ibtn"
      onClick={() => void share()}
      aria-label="Share this venue"
    >
      <Icon name={copied ? "check" : "share"} size={18} />
      <span className="ibtn-label">{copied ? "Link copied" : "Share"}</span>
    </button>
  );
}
