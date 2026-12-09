'use client';

import { AnimatePresence, motion } from 'motion/react';
import { Dialog } from '@base-ui/react/dialog';
import { Check, Copy, X } from 'lucide-react';
import { useRef, useState } from 'react';

const PROMPT_TEXT = 'text-secondary font-mono text-xs leading-relaxed wrap-break-word whitespace-pre-wrap';

// Eased stops instead of a two-stop linear fade, which shows a visible edge where it turns solid.
const FADE = `linear-gradient(to top, ${[
  [100, 0],
  [100, 16],
  [88, 32],
  [66, 48],
  [42, 63],
  [22, 77],
  [8, 89],
  [0, 100],
]
  .map(([alpha, at]) => `color-mix(in oklch, var(--color-neutral-50) ${alpha}%, transparent) ${at}%`)
  .join(', ')})`;

export function PromptPanel({ name, prompt }: { name: string; prompt: string }) {
  return (
    <Dialog.Root>
      <div className="relative h-[188px] w-full overflow-hidden rounded-b-xl border-t bg-neutral-50">
        <pre className={`${PROMPT_TEXT} p-4 pr-12`}>{prompt}</pre>
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-28"
          style={{ backgroundImage: FADE }}
        />
        <Dialog.Trigger className="text-secondary hover:text-primary absolute bottom-3 left-1/2 -translate-x-1/2 cursor-pointer rounded-full bg-white px-3 py-1 text-xs font-medium whitespace-nowrap shadow-[0_0_0_1px_rgba(0,0,0,0.08),0_1px_2px_rgba(0,0,0,0.06)] transition duration-150 ease-out hover:bg-neutral-100 active:scale-97">
          Show prompt
        </Dialog.Trigger>
        <CopyButton text={prompt} className="absolute top-3 right-3" />
      </div>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-backdrop backdrop-blur-xs transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
        <Dialog.Popup className="fixed top-1/2 left-1/2 z-50 flex max-h-[min(720px,calc(100dvh-32px))] w-[calc(100vw-32px)] max-w-[640px] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.08),0_24px_48px_-12px_rgba(0,0,0,0.18),0_12px_24px_-6px_rgba(0,0,0,0.06)] transition-[opacity,scale] duration-200 ease-out data-[ending-style]:scale-96 data-[ending-style]:opacity-0 data-[starting-style]:scale-96 data-[starting-style]:opacity-0">
          <div className="flex h-13 shrink-0 items-center gap-2 border-b bg-neutral-50 pr-3 pl-4">
            <Dialog.Title className="text-sm font-medium">{name} prompt</Dialog.Title>
            <Dialog.Description className="sr-only">
              Paste this prompt into your coding agent to build the {name} snippet.
            </Dialog.Description>
            <CopyButton text={prompt} className="ml-auto" />
            <Dialog.Close
              aria-label="Close"
              className="text-tertiary hover:text-primary flex size-6 cursor-pointer items-center justify-center rounded transition-colors hover:bg-neutral-100"
            >
              <X className="size-3.5" />
            </Dialog.Close>
          </div>
          <pre className={`${PROMPT_TEXT} overflow-y-auto p-4`}>{prompt}</pre>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function CopyButton({ text, className }: { text: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  const timeout = useRef<ReturnType<typeof setTimeout>>(undefined);

  async function copy() {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    clearTimeout(timeout.current);
    timeout.current = setTimeout(() => setCopied(false), 1500);
  }

  return (
    <button
      type="button"
      aria-label="Copy prompt"
      onClick={copy}
      className={`text-tertiary hover:text-primary flex size-6 cursor-pointer items-center justify-center rounded transition-colors hover:bg-neutral-100 ${className ?? ''}`}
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
