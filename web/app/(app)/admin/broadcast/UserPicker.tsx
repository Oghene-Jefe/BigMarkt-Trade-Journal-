"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { searchUsersAction, type FoundUser } from "../actions";

export const personName = (u: FoundUser) => u.display_name || u.username || u.email || "Unnamed";

export default function UserPicker({ chosen, onChange }: { chosen: FoundUser[]; onChange: (u: FoundUser[]) => void }) {
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<FoundUser[] | null>(null);

  useEffect(() => {
    if (query.trim().length < 2) {
      setFound(null);
      return;
    }
    let stale = false;
    const t = setTimeout(async () => {
      const users = await searchUsersAction(query).catch(() => []);
      if (!stale) setFound(users);
    }, 250);
    return () => {
      stale = true;
      clearTimeout(t);
    };
  }, [query]);

  const options = (found ?? []).filter((f) => !chosen.some((c) => c.id === f.id));

  return (
    <div className="space-y-2">
      {chosen.length > 0 ? (
        <ul className="flex flex-wrap gap-2">
          {chosen.map((u) => (
            <li key={u.id} className="flex items-center gap-1 rounded-md border border-gold px-2 py-1 text-xs text-gold">
              {personName(u)}
              <button type="button" aria-label={`Remove ${personName(u)}`} onClick={() => onChange(chosen.filter((c) => c.id !== u.id))}>
                <X size={12} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <input
        type="search"
        aria-label="Find people"
        placeholder="Type a name, username or email"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.preventDefault(); // would send the message
        }}
        className="w-full rounded-md border border-white/10 bg-bg px-3 py-2 text-sm text-white outline-none focus:border-gold/40"
      />
      {found ? (
        options.length === 0 ? (
          <p className="text-xs text-muted">Nobody else matches.</p>
        ) : (
          <ul className="divide-y divide-white/5 rounded-md border border-white/10 bg-panel">
            {options.map((u) => (
              <li key={u.id}>
                <button
                  type="button"
                  onClick={() => {
                    onChange([...chosen, u]);
                    setQuery("");
                  }}
                  className="w-full px-3 py-2 text-left hover:bg-white/5"
                >
                  <span className="block text-sm text-white">{personName(u)}</span>
                  <span className="block break-all text-xs text-muted">
                    {[u.username ? `@${u.username}` : null, u.email].filter(Boolean).join(" · ")}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )
      ) : null}
    </div>
  );
}
