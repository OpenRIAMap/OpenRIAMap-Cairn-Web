import {useId, type ReactNode, type ComponentPropsWithoutRef} from 'react';
import type {LucideIcon} from 'lucide-react';

type TitleProps = {title: string; icon: LucideIcon};
export const settingsGroup = 'space-y-2 rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm';

export function SettingsSection({title, icon: Icon, children, grouped = true}: TitleProps & {children: ReactNode; grouped?: boolean}) {
  const heading = useId();
  return <section aria-labelledby={heading} className="min-w-0 space-y-2 break-words">
    <h3 id={heading} className="flex items-center gap-2 text-sm font-medium text-gray-700">
      <Icon aria-hidden="true" className="h-4 w-4 shrink-0"/><span>{title}</span>
    </h3>
    {grouped ? <div className={settingsGroup}>{children}</div> : children}
  </section>;
}

export function SettingsDisclosure({title, icon: Icon, children, ...props}: TitleProps & ComponentPropsWithoutRef<'details'>) {
  return <details {...props} className="cm-settings-module">
    <summary className="cm-settings-heading cursor-pointer py-1 text-sm font-medium text-gray-700">
      <Icon aria-hidden="true" className="h-4 w-4 shrink-0"/><span>{title}</span>
    </summary>
    <div className="space-y-3 pt-2">{children}</div>
  </details>;
}
