import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { showToast } from '@/components/Toast';

interface Props {
  title: string;
  shareUrl: string;
  ogUrl: string;
}

export function ShareCard({ title, shareUrl, ogUrl }: Props) {
  const [open, setOpen] = useState(false);

  const tweet = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
    `Just got scored on "${title}" by @codesense — ${shareUrl}`,
  )}`;
  const linkedin = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`;

  const copy = async () => {
    await navigator.clipboard.writeText(shareUrl);
    showToast('Share link copied');
  };

  return (
    <Card className="p-4 border-border space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold tracking-tight">Share</h3>
        <Button
          variant="ghost"
          size="xs"
          onClick={() => setOpen((o) => !o)}
          aria-label={open ? 'Hide share preview' : 'Show share preview'}
        >
          {open ? 'hide' : 'preview'}
        </Button>
      </div>
      {open && (
        <div className="border border-border rounded-sm overflow-hidden bg-muted/40">
          <img
            src={ogUrl}
            alt="OG share preview"
            className="block w-full aspect-[1200/630]"
            loading="lazy"
          />
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onClick={copy}>
          Copy link
        </Button>
        <Button asChild size="sm" variant="outline">
          <a href={tweet} target="_blank" rel="noreferrer">
            Twitter
          </a>
        </Button>
        <Button asChild size="sm" variant="outline">
          <a href={linkedin} target="_blank" rel="noreferrer">
            LinkedIn
          </a>
        </Button>
      </div>
    </Card>
  );
}
