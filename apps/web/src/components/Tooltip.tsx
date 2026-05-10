import { Provider, Root, Trigger, Portal, Content, Arrow } from '@radix-ui/react-tooltip';
import { type ReactNode } from 'react';

export function TooltipProvider({ children }: { children: ReactNode }) {
  return <Provider delayDuration={200}>{children}</Provider>;
}

export function Tooltip({
  children,
  content,
  side = 'top',
}: {
  children: ReactNode;
  content: ReactNode;
  side?: 'top' | 'right' | 'bottom' | 'left';
}) {
  return (
    <Root>
      <Trigger asChild>{children}</Trigger>
      <Portal>
        <Content
          side={side}
          sideOffset={6}
          className="z-50 max-w-xs rounded-md border border-border bg-card px-3 py-2 text-xs text-foreground shadow-md"
        >
          {content}
          <Arrow className="fill-card" />
        </Content>
      </Portal>
    </Root>
  );
}
