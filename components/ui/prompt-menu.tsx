'use client';

import { type ComponentProps, useRef, useState } from 'react';
import { Check, Copy, Ellipsis, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { IconTooltip } from '@/components/ui/tooltip';
import { Dialog } from '@base-ui/react/dialog';
import { Menu } from '@base-ui/react/menu';

const ICON_BUTTON =
  'text-tertiary hover:text-primary flex size-6 cursor-pointer items-center justify-center rounded transition-colors hover:bg-neutral-100';

export function PromptMenu({ name, prompt }: { name: string; prompt: string }) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  return (
    <>
      <Menu.Root>
        <IconTooltip label="More actions">
          <Menu.Trigger
            ref={triggerRef}
            aria-label="More actions"
            className={`${ICON_BUTTON} data-[popup-open]:text-primary data-[popup-open]:bg-neutral-100`}
          >
            <Ellipsis className="size-3.5" />
          </Menu.Trigger>
        </IconTooltip>
        <Menu.Portal>
          <Menu.Positioner side="bottom" align="end" sideOffset={6} className="z-30">
            <Menu.Popup className="min-w-36 origin-(--transform-origin) rounded-lg bg-white p-1 text-sm shadow-[0_0_0_1px_rgba(0,0,0,0.08),0_8px_16px_-4px_rgba(0,0,0,0.08),0_2px_4px_-1px_rgba(0,0,0,0.04)] transition-[opacity,scale] duration-150 ease-out data-[ending-style]:scale-95 data-[ending-style]:opacity-0 data-[starting-style]:scale-95 data-[starting-style]:opacity-0">
              <Menu.Item
                onClick={() => setDialogOpen(true)}
                className="text-secondary data-[highlighted]:text-primary flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 outline-none select-none data-[highlighted]:bg-neutral-100"
              >
                <Copy className="size-3.5" />
                Copy prompt
              </Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
      <Dialog.Root open={dialogOpen} onOpenChange={setDialogOpen}>
        <Dialog.Portal>
          <Dialog.Backdrop className="bg-backdrop fixed inset-0 z-40 backdrop-blur-xs transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
          <Dialog.Popup
            finalFocus={triggerRef}
            className="fixed top-1/2 left-1/2 z-50 flex max-h-[min(720px,calc(100dvh-32px))] w-[calc(100vw-32px)] max-w-[640px] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.08),0_24px_48px_-12px_rgba(0,0,0,0.18),0_12px_24px_-6px_rgba(0,0,0,0.06)] transition-[opacity,scale] duration-200 ease-out data-[ending-style]:scale-96 data-[ending-style]:opacity-0 data-[starting-style]:scale-96 data-[starting-style]:opacity-0"
          >
            <div className="flex h-13 shrink-0 items-center gap-2 border-b bg-neutral-50 pr-3 pl-4">
              <Dialog.Title className="text-sm font-medium">{name} prompt</Dialog.Title>
              <Dialog.Description className="sr-only">
                Paste this prompt into your coding agent to build the {name} snippet.
              </Dialog.Description>
              <IconTooltip label="Copy prompt">
                <CopyButton text={prompt} className="ml-auto" />
              </IconTooltip>
              <IconTooltip label="Close">
                <Dialog.Close aria-label="Close" className={ICON_BUTTON}>
                  <X className="size-3.5" />
                </Dialog.Close>
              </IconTooltip>
            </div>
            <pre className="text-secondary overflow-y-auto p-4 font-mono text-xs leading-relaxed wrap-break-word whitespace-pre-wrap">
              {prompt}
            </pre>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}

function CopyButton({
  text,
  className,
  onClick,
  ...props
}: ComponentProps<'button'> & { text: string }) {
  const [copied, setCopied] = useState(false);
  const timeout = useRef<ReturnType<typeof setTimeout>>(undefined);

  async function copy(event: React.MouseEvent<HTMLButtonElement>) {
    onClick?.(event);
    await navigator.clipboard.writeText(text);
    setCopied(true);
    clearTimeout(timeout.current);
    timeout.current = setTimeout(() => setCopied(false), 1500);
  }

  return (
    <button
      {...props}
      type="button"
      aria-label="Copy prompt"
      onClick={copy}
      className={`${ICON_BUTTON} ${className ?? ''}`}
    >
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={copied ? 'check' : 'copy'}
          initial={{ opacity: 0, scale: 0.5, filter: 'blur(2px)' }}
          animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
          exit={{ opacity: 0, scale: 0.5, filter: 'blur(2px)' }}
          transition={{ type: 'spring', bounce: 0, duration: 0.3 }}
        >
          {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
        </motion.span>
      </AnimatePresence>
    </button>
  );
}
