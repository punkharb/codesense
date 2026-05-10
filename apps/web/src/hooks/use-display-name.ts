import { useEffect, useState } from 'react';
import { getDisplayName, onDisplayNameChange } from '@/lib/session';

export function useDisplayName(): string | null {
  const [name, setName] = useState<string | null>(() => getDisplayName());
  useEffect(() => {
    const off = onDisplayNameChange(() => setName(getDisplayName()));
    return off;
  }, []);
  return name;
}
