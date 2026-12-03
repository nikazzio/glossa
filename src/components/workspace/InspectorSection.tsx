import { useId, useState, type ReactNode } from 'react';
import { ChevronDown, type LucideIcon } from 'lucide-react';
import { SectionLabel } from '../ui';

export function InspectorSection({ label, icon, children, initiallyOpen = true, collapsedStatus, nested, actions, fillHeight, expanded, onExpandedChange }: {
  label: string;
  icon: LucideIcon;
  children: ReactNode;
  initiallyOpen?: boolean;
  collapsedStatus?: string;
  nested?: boolean;
  actions?: ReactNode;
  fillHeight?: boolean;
  expanded?: boolean;
  onExpandedChange?: (open: boolean) => void;
}) {
  const [localOpen, setOpen] = useState(initiallyOpen);
  const open = expanded ?? localOpen;
  const toggle = () => {
    if (expanded === undefined) setOpen(!open);
    onExpandedChange?.(!open);
  };
  const bodyId = useId();
  return (
    <section aria-label={label} className={`min-w-0 ${nested ? 'ml-1 border-l border-rule pl-3' : 'border-t border-rule pt-2'} ${fillHeight && open ? 'flex min-h-0 flex-1 flex-col' : ''}`}>
      <div className="flex items-center gap-2">
        <button type="button" aria-expanded={open} aria-controls={bodyId} onClick={toggle}
          className="flex min-w-0 flex-1 items-center gap-2 rounded-sm py-1 text-left text-editorial-muted hover:text-editorial-accent focus-visible:outline-editorial-accent">
          <SectionLabel label={label} icon={icon} />
          <ChevronDown size={14} aria-hidden="true" className={`ml-auto shrink-0 transition-transform motion-reduce:transition-none ${open ? '' : '-rotate-90'}`} />
        </button>
        {actions}
      </div>
      {!open && collapsedStatus && <p role="status" className="text-xs text-editorial-muted">{collapsedStatus}</p>}
      <div id={bodyId} inert={!open} aria-hidden={!open}
        className={`grid transition-[grid-template-rows,opacity,visibility] duration-[180ms] ease-out motion-reduce:transition-none ${open ? 'visible grid-rows-[1fr] opacity-100' : 'invisible grid-rows-[0fr] opacity-0'} ${fillHeight && open ? 'min-h-0 flex-1' : ''}`}>
        <div className={`min-h-0 ${open ? 'overflow-clip' : 'overflow-hidden'} ${fillHeight ? 'flex flex-col' : ''}`}>
          <div className={fillHeight ? 'flex min-h-0 flex-1 flex-col pt-2' : 'space-y-2 pt-2'}>{children}</div>
        </div>
      </div>
    </section>
  );
}
