import type { ReactNode, Ref } from 'react';
import { theme } from '../../theme/theme';
import { cn } from '../../theme/cn';

type PageShellProps = {
  header?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  className?: string;
  /** Ref for the message scroll container (use instead of scrollIntoView on document) */
  bodyScrollRef?: Ref<HTMLDivElement>;
};

/** Header + scrollable body + footer. Sidebar lives in Layout grid, never scrolls away. */
export default function PageShell({
  header,
  footer,
  children,
  className,
  bodyScrollRef,
}: PageShellProps) {
  return (
    <div className={cn(theme.page.shell, className)}>
      {header}

      <div ref={bodyScrollRef} className={theme.page.bodyScroll}>
        <div className={theme.page.bodyScrollInner}>{children}</div>
      </div>

      {footer}
    </div>
  );
}
