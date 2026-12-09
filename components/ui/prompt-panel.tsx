'use client';

import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { useId, useRef, useState } from 'react';
import useMeasure from '@/hooks/use-measure';
import { Check, Copy } from 'lucide-react';
import { cn } from '@/lib/utils';

const COLLAPSED_LINES = 8;
// A text-xs leading-relaxed line is 19.5px tall, and the pre's p-4 adds 32px.
const COLLAPSED_HEIGHT = COLLAPSED_LINES * 19.5 + 32;

type Phase = 'collapsed' | 'expanded' | 'collapsing';

interface CollapseAnchor {
  scrollY: number;
  startHeight: number;
  hiddenBelow: number;
}

export function PromptPanel({ prompt }: { prompt: string }) {
  const id = useId();
  const preRef = useRef(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const clipRef = useRef<HTMLDivElement>(null);
  const anchor = useRef<CollapseAnchor | null>(null);
  const [phase, setPhase] = useState<Phase>('collapsed');
  const { height } = useMeasure({ ref: preRef });

  // The server HTML has no measurement, so guess from the line count to render long prompts collapsed without a flash.
  const clips = height
    ? height > COLLAPSED_HEIGHT
    : prompt.trimEnd().split('\n').length > COLLAPSED_LINES;
  const expanded = phase === 'expanded';

  function toggle() {
    if (expanded) {
      const panel = panelRef.current!.getBoundingClientRect();
      // With the panel's top scrolled away, a plain collapse would leave the reader far below the panel.
      anchor.current =
        panel.top < 0
          ? {
              scrollY: window.scrollY,
              startHeight: clipRef.current!.offsetHeight,
              hiddenBelow: Math.max(0, panel.bottom - window.innerHeight),
            }
          : null;
      setPhase('collapsing');
    } else {
      anchor.current = null;
      setPhase('expanded');
    }
  }

  return (
    <MotionConfig transition={{ type: 'spring', bounce: 0, duration: 0.3 }}>
      <div ref={panelRef} className="relative w-full rounded-b-xl border-t bg-neutral-50">
        <motion.div
          ref={clipRef}
          className={cn('overflow-hidden', clips && 'pb-8')}
          initial={false}
          animate={{ height: clips && !expanded ? COLLAPSED_HEIGHT : 'auto' }}
          onUpdate={(latest) => {
            const a = anchor.current;
            if (!a || typeof latest.height !== 'number') return;
            // Scroll with the collapse so the pill stays under the pointer.
            const shrunk = a.startHeight - latest.height;
            window.scrollTo(0, a.scrollY - Math.max(0, shrunk - a.hiddenBelow));
          }}
          onAnimationComplete={() => {
            anchor.current = null;
            if (phase === 'collapsing') setPhase('collapsed');
          }}
        >
          <pre
            ref={preRef}
            id={id}
            className="text-secondary p-4 pr-12 font-mono text-xs leading-relaxed wrap-break-word whitespace-pre-wrap"
          >
            {prompt}
          </pre>
        </motion.div>
        {clips && (
          <>
            <motion.div
              aria-hidden
              className="pointer-events-none absolute inset-x-0 bottom-0 h-20 rounded-b-xl bg-linear-to-t from-neutral-50"
              initial={false}
              animate={{ opacity: expanded ? 0 : 1 }}
            />
            <div className={cn('bottom-0 h-0', phase === 'collapsed' ? 'relative' : 'sticky')}>
              <button
                type="button"
                aria-expanded={expanded}
                aria-controls={id}
                onClick={toggle}
                className="text-secondary hover:text-primary absolute bottom-3 left-1/2 -translate-x-1/2 cursor-pointer rounded-full border bg-white px-3 py-1 text-xs font-medium whitespace-nowrap shadow-xs transition duration-150 ease-out hover:bg-neutral-100 active:scale-97"
              >
                {expanded ? 'Hide prompt' : 'Show prompt'}
              </button>
            </div>
          </>
        )}
        <CopyButton text={prompt} />
      </div>
    </MotionConfig>
  );
}

function CopyButton({ text }: { text: string }) {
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
      className="text-tertiary hover:text-primary absolute top-3 right-3 flex size-6 cursor-pointer items-center justify-center rounded transition-colors hover:bg-neutral-100"
    >
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={copied ? 'check' : 'copy'}
          initial={{ opacity: 0, scale: 0.5, filter: 'blur(2px)' }}
          animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
          exit={{ opacity: 0, scale: 0.5, filter: 'blur(2px)' }}
        >
          {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
        </motion.span>
      </AnimatePresence>
    </button>
  );
}
