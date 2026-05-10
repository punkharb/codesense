import { useEffect, useState } from 'react';
import { getDisplayName, setDisplayName } from '@/lib/session';
import { Button } from '@/components/ui/button';

export function NamePromptModal() {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState('');

  useEffect(() => {
    if (!getDisplayName()) setOpen(true);
  }, []);

  if (!open) return null;

  const submit = () => {
    const trimmed = value.trim();
    if (trimmed.length === 0) return;
    setDisplayName(trimmed);
    setOpen(false);
  };

  return (
    <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="border border-border bg-card rounded-sm p-6 max-w-md w-full space-y-4 shadow-2xl">
        <div className="space-y-1">
          <h2 className="text-xl font-semibold tracking-tight">Pick a display name</h2>
          <p className="text-sm text-muted-foreground">
            Shown in battles so opponents know who they're playing. No password, no account — just a
            name.
          </p>
        </div>
        <input
          autoFocus
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') submit();
          }}
          placeholder="e.g. coderkid"
          maxLength={30}
          className="w-full bg-background border border-border rounded-sm px-3 py-2 font-mono text-sm focus:outline-none focus:border-accent"
        />
        <div className="flex items-center justify-between gap-3">
          <span className="text-[10px] font-mono text-muted-foreground">
            {value.trim().length}/30 · stored in this browser only
          </span>
          <Button onClick={submit} disabled={value.trim().length === 0}>
            Save
          </Button>
        </div>
      </div>
    </div>
  );
}
