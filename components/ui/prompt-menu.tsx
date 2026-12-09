'use client';

import { type ComponentProps, useRef, useState } from 'react';
import { Check, Copy, Ellipsis, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { IconTooltip } from '@/components/ui/tooltip';
import { Dialog } from '@base-ui/react/dialog';
import { Menu } from '@base-ui/react/menu';

const ICON_BUTTON =
  'text-tertiary hover:text-primary flex size-6 cursor-pointer items-center justify-center rounded transition-colors hover:bg-neutral-100';

const MENU_ITEM =
  'text-secondary data-highlighted:text-primary flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 outline-none select-none data-highlighted:bg-neutral-100';

// v0's open endpoint caps `prompt` at 500 characters, so the full prompt goes in as a PROMPT.md file and the short prompt points at it.
function openInV0Url(name: string, prompt: string) {
  const bytes = new TextEncoder().encode(prompt);
  const params = new URLSearchParams({
    title: name,
    prompt:
      'Build the component described in PROMPT.md. Follow its layout, behavior and motion closely, and use the reference source it links for exact values.',
    content: btoa(String.fromCharCode(...bytes)),
    target: 'PROMPT.md',
  });
  return `https://v0.app/chat/api/open?${params}`;
}

function V0Logo() {
  return (
    <svg viewBox="66.664 11.25 19.841 9.86" fill="currentColor" aria-hidden className="w-3.5">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M78.765 13h4.365c.112 0 .222.011.327.033l-4.685 4.734a1.653 1.653 0 0 1-.007-.155V13Zm-.004 0v-1.75h4.369a3.375 3.375 0 0 1 3.375 3.375v4.617H84.76v1.745h-4.37a3.375 3.375 0 0 1-3.375-3.375V13h1.746Zm5.994 6.237v-4.612c0-.128-.015-.252-.043-.372l-4.847 4.898c.165.056.341.086.525.086h4.365Zm-18.09-6.233 6.723 7.692c.732.838 2.112.32 2.112-.793v-6.9h-1.75v5.448l-4.762-5.447h-2.324Z"
      />
    </svg>
  );
}

export function PromptMenu({ name, prompt }: { name: string; prompt: string }) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  return (
    <>
      {/* Not modal, so the menu doesn't lock page scroll. Base UI's lock keeps an empty scrollbar column that shows as a white strip beside the dialog opened from here (see the scroll lock in globals.css). */}
      <Menu.Root modal={false}>
        <IconTooltip label="More actions">
          <Menu.Trigger
            ref={triggerRef}
            aria-label="More actions"
            className={`${ICON_BUTTON} data-popup-open:text-primary data-popup-open:bg-neutral-100`}
          >
            <Ellipsis className="size-3.5" />
          </Menu.Trigger>
        </IconTooltip>
        <Menu.Portal>
          <Menu.Positioner side="bottom" align="end" sideOffset={6} className="z-30">
            <Menu.Popup className="shadow-popover min-w-36 origin-(--transform-origin) rounded-lg bg-white p-1 text-sm transition-[opacity,scale] duration-150 ease-out data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
              <Menu.Item onClick={() => setDialogOpen(true)} className={MENU_ITEM}>
                <Copy className="size-3.5" />
                Copy prompt
              </Menu.Item>
              <Menu.LinkItem
                href={openInV0Url(name, prompt)}
                target="_blank"
                rel="noreferrer"
                closeOnClick
                className={MENU_ITEM}
              >
                <span className="flex size-3.5 items-center justify-center">
                  <V0Logo />
                </span>
                Build in v0
              </Menu.LinkItem>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
      <Dialog.Root open={dialogOpen} onOpenChange={setDialogOpen}>
        <Dialog.Portal>
          <Dialog.Backdrop className="bg-backdrop fixed inset-0 z-40 backdrop-blur-xs transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0" />
          <Dialog.Popup
            finalFocus={triggerRef}
            className="shadow-dialog fixed top-1/2 left-1/2 z-50 flex max-h-[min(720px,calc(100dvh-32px))] w-[calc(100vw-32px)] max-w-160 -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl bg-white transition-[opacity,scale] duration-200 ease-out data-ending-style:scale-96 data-ending-style:opacity-0 data-starting-style:scale-96 data-starting-style:opacity-0"
          >
            <div className="flex h-13 shrink-0 items-center gap-2 border-b pr-3 pl-4">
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
            <pre className="text-secondary styled-scrollbar overflow-y-auto p-4 font-mono text-xs leading-relaxed wrap-break-word whitespace-pre-wrap">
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
