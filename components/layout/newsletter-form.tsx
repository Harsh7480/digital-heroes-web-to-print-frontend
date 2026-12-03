"use client";

import { useState } from "react";
import { Check, Send } from "lucide-react";
import { Button } from "@/components/ui/button";

export function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (!email.trim()) return;
        setDone(true);
        setEmail("");
      }}
      className="mt-4"
    >
      {done ? (
        <p className="flex items-center gap-2 rounded-xl bg-emerald-500/10 px-3.5 py-2.5 text-sm text-emerald-300 ring-1 ring-inset ring-emerald-400/30">
          <Check className="h-4 w-4" /> You&apos;re on the list. Welcome aboard!
        </p>
      ) : (
        <div className="flex items-center gap-2 rounded-xl bg-white/5 p-1.5 ring-1 ring-inset ring-white/15">
          <input
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@company.com"
            className="min-w-0 flex-1 bg-transparent px-2.5 py-1.5 text-sm text-white placeholder:text-slate-500 focus:outline-none"
          />
          <Button type="submit" size="sm" variant="accent" aria-label="Subscribe">
            <Send className="h-4 w-4" />
          </Button>
        </div>
      )}
    </form>
  );
}
