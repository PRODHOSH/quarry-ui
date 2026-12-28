"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { CopyButton } from "@/components/site/copy-button";
import { asPage, withSettings } from "@/lib/usage";
import { PLAYGROUNDS } from "@/registry/playgrounds";

type Values = Record<string, unknown>;
const Setup = createContext<{ values: Values; code: string; touched: boolean; set: (key: string, value: unknown) => void; reset: () => void }>({ values: {}, code: "", touched: false, set: () => {}, reset: () => {} });
export const useSetup = () => useContext(Setup);

/** Holds what somebody changed under the preview, so the example further down the page shows the same thing. */
export function SetupProvider({ name, usage, children }: { name: string; usage: string; children: ReactNode }) {
  const start = Object.fromEntries((PLAYGROUNDS[name] ?? []).map((c) => [c.key, c.value]));
  const [values, setValues] = useState<Values>(start);
  const changed = Object.fromEntries(Object.entries(values).filter(([k, v]) => v !== start[k])), touched = Object.keys(changed).length > 0;
  const code = usage && asPage(touched ? withSettings(usage, changed) : usage);
  return <Setup.Provider value={{ values, code, touched, set: (k, v) => setValues((now) => ({ ...now, [k]: v })), reset: () => setValues(start) }}>{children}</Setup.Provider>;
}

/** The example. It comes coloured from the server, and turns into your own version once a setting changes. */
export function Example({ children }: { children: ReactNode }) {
  const { code, touched } = useSetup();
  if (!touched) return children;
  return (
    <div className="overflow-hidden rounded-2xl bg-card">
      <div className="flex items-center justify-between border-b py-1.5 pl-4 pr-2"><span className="font-mono text-xs text-muted-foreground">app/page.tsx, with your settings</span><CopyButton value={code} /></div>
      <pre className="overflow-x-auto p-4 font-mono text-sm leading-relaxed"><code>{code}</code></pre>
    </div>
  );
}
