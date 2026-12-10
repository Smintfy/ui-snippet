'use client';

import {
  type Dispatch,
  Fragment,
  type ReactElement,
  type ReactNode,
  useEffect,
  useReducer,
  useRef,
} from 'react';
import {
  type Answers,
  answeredCount,
  article,
  phrases,
  prefilled,
  sentence,
  shownText,
} from './questions';
import { type Action, reducer, type State, timedTransitions } from './machine';
import { ArrowUp, CornerDownLeft, Paperclip, Square } from 'lucide-react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { TextShimmer } from '@/components/ui/text-shimmer';
import { ComposerText, LockedInput } from './locked-input';
import { Tooltip } from '@base-ui/react/tooltip';
import { QuestionMenu } from './question-menu';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

const buttonIcons = {
  send: <ArrowUp className="size-4" />,
  stop: <Square className="size-3 fill-current" />,
};

interface ComposerButton {
  label: string;
  action: Action;
  icon: keyof typeof buttonIcons;
  disabled?: boolean;
}

const stopButton: ComposerButton = { label: 'Stop', action: { type: 'reset' }, icon: 'stop' };

const sendNowButton: ComposerButton = {
  label: 'Send now',
  action: { type: 'submit' },
  icon: 'send',
};

const composerButtons: Record<State['status'], ComposerButton> = {
  idle: { label: 'Send', action: { type: 'send' }, icon: 'send' },
  processing: stopButton,
  highlighted: stopButton,
  asking: sendNowButton,
  reviewing: sendNowButton,
  sent: { label: 'Send', action: { type: 'send' }, icon: 'send', disabled: true },
};

const visible = { opacity: 1, scale: 1, filter: 'blur(0px)' };
// The face scales on press while the button around it keeps its full hitbox.
const buttonFaceClass =
  'grid size-full place-items-center rounded-full transition-[scale,color,opacity] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] group-active:scale-95';

const buttonContentHidden = { opacity: 0, scale: 0.6, filter: 'blur(2.5px)' };
const buttonContentTransition = { type: 'spring', bounce: 0, duration: 0.2 } as const;

function Sentence({
  activePhrase,
  answers,
  dispatch,
}: {
  activePhrase: number | null;
  answers: Answers;
  dispatch: Dispatch<Action>;
}) {
  return sentence.map((part) => {
    if (typeof part === 'string') return part;
    const index = phrases.indexOf(part);
    const active = index === activePhrase;
    const shown = shownText(part, answers);
    const count = answeredCount(part.question, answers);
    const showCount = part.question.kind === 'group' && count > 0;
    return (
      <Fragment key={part.text}>
        {part.noun && `${article(shown)} `}
        <button
          type="button"
          aria-expanded={active}
          aria-label={showCount ? `${shown}, ${count} answered` : undefined}
          contentEditable={false}
          onClick={() => dispatch({ type: 'ask', phrase: index })}
          className="-mx-px cursor-pointer rounded-[3px] select-none"
        >
          <span
            className={cn(
              'rounded-[3px] box-decoration-clone px-px py-px',
              active
                ? 'bg-cyan-800 text-white'
                : count > 0
                  ? 'text-cyan-800'
                  : 'bg-cyan-600/10 text-cyan-800',
            )}
          >
            {shown}
          </span>
          {showCount && (
            <span
              aria-hidden
              className="ml-0.5 align-[0.5em] text-[11px] leading-[0] text-cyan-800 tabular-nums"
            >
              +{count}
            </span>
          )}
        </button>
      </Fragment>
    );
  });
}

function composerText(
  state: State,
  dispatch: Dispatch<Action>,
): { key: string; text: ReactNode } | null {
  switch (state.status) {
    case 'idle':
      return { key: 'prefilled', text: prefilled };
    case 'processing':
      return {
        key: 'processing',
        text: (
          <TextShimmer duration={1} className="text-[15px] leading-6">
            {prefilled}
          </TextShimmer>
        ),
      };
    case 'highlighted':
      return {
        key: 'phrases',
        text: <Sentence activePhrase={null} answers={{}} dispatch={dispatch} />,
      };
    case 'asking':
      return {
        key: 'phrases',
        text: <Sentence activePhrase={state.phrase} answers={state.answers} dispatch={dispatch} />,
      };
    case 'reviewing':
      return {
        key: 'phrases',
        text: <Sentence activePhrase={null} answers={state.answers} dispatch={dispatch} />,
      };
    case 'sent':
      return null;
  }
}

function ComposerTooltip({
  label,
  shortcut,
  disabled,
  children,
}: {
  label: string;
  shortcut?: boolean;
  disabled?: boolean;
  children: ReactElement;
}) {
  return (
    <Tooltip.Root disabled={disabled}>
      <Tooltip.Trigger render={children} />
      <Tooltip.Portal>
        <Tooltip.Positioner sideOffset={6} className="z-60">
          <Tooltip.Popup
            className={cn(
              'flex origin-(--transform-origin) items-center gap-1.5 rounded-md bg-neutral-900 px-2 py-1 text-xs text-white transition-[opacity,scale] duration-125 ease-[cubic-bezier(0.23,1,0.32,1)] data-ending-style:scale-97 data-ending-style:opacity-0 data-instant:duration-0 data-starting-style:scale-97 data-starting-style:opacity-0',
              // The kbd sits 4px from the top and bottom, so match that on the right.
              shortcut && 'pr-1',
            )}
          >
            {label}
            {shortcut && (
              <kbd aria-label="Enter" className="flex h-4 items-center rounded-sm bg-white/15 px-1">
                <CornerDownLeft className="size-3" />
              </kbd>
            )}
          </Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

export function QuestionPrompt() {
  const [state, applyAction] = useReducer(reducer, { status: 'idle' });
  const composerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const transition = timedTransitions[state.status];
    if (!transition) return;
    const timer = setTimeout(() => applyAction(transition.action), transition.delay);
    return () => clearTimeout(timer);
  }, [state.status]);

  function dispatch(action: Action) {
    const sending =
      action.type === 'submit' && (state.status === 'asking' || state.status === 'reviewing');
    if (sending) {
      toast.message('Message sent', {
        description: 'Too bad there’s no AI on the other end.',
      });
    }
    const closingMenu =
      sending || (action.type === 'dismiss' && state.status === 'asking' && state.field === null);
    // A closing menu, or a disabled Send, would drop focus to the page.
    if (closingMenu && composerRef.current!.contains(document.activeElement)) {
      inputRef.current!.focus({ preventScroll: true });
    }
    applyAction(action);
  }

  const button = composerButtons[state.status];
  // The sentence only asks about phrases, so it skips the submit side effects in dispatch.
  const composer = composerText(state, applyAction);
  const clearing = state.status === 'sent' || (state.status === 'idle' && state.refilled === true);

  return (
    <MotionConfig transition={{ type: 'spring', bounce: 0, duration: 0.3 }} reducedMotion="user">
      <div className="flex h-92.5 w-full max-w-md flex-col justify-end text-neutral-900">
        <p aria-live="polite" className="sr-only">
          {state.status === 'processing' ? 'Processing' : ''}
        </p>
        <div
          ref={composerRef}
          data-composer
          onKeyDown={(event) => {
            if (event.key === 'Escape') dispatch({ type: 'dismiss' });
          }}
          className="relative"
        >
          <AnimatePresence>
            {state.status === 'asking' && (
              <QuestionMenu key="menu" state={state} dispatch={dispatch} />
            )}
          </AnimatePresence>
          <div className="rounded-xl bg-[#f4f4f4] p-3.5 text-[15px] leading-6">
            <LockedInput
              ref={inputRef}
              contentKey={composer?.key ?? 'empty'}
              onEnter={() => {
                if (button.icon === 'send' && !button.disabled) dispatch(button.action);
              }}
            >
              <AnimatePresence initial={false} custom={clearing}>
                {composer && (
                  <ComposerText key={composer.key} clearing={clearing}>
                    {composer.text}
                  </ComposerText>
                )}
              </AnimatePresence>
            </LockedInput>
            <Tooltip.Provider delay={400}>
              <div className="mt-1.5 flex h-8 items-center justify-between">
                <ComposerTooltip label="Attach files">
                  <button
                    type="button"
                    aria-label="Attach files"
                    className="group size-8 cursor-pointer rounded-full select-none"
                  >
                    <span
                      className={cn(
                        buttonFaceClass,
                        'bg-white text-neutral-500 group-hover:text-neutral-900',
                      )}
                    >
                      <Paperclip className="size-3.5 -rotate-45" />
                    </span>
                  </button>
                </ComposerTooltip>
                <ComposerTooltip
                  label={button.label}
                  shortcut
                  disabled={button.icon === 'stop' || button.disabled}
                >
                  <button
                    type="button"
                    aria-label={button.label}
                    disabled={button.disabled}
                    onClick={() => dispatch(button.action)}
                    className="group size-8 cursor-pointer rounded-full select-none disabled:pointer-events-none"
                  >
                    <span
                      className={cn(
                        buttonFaceClass,
                        'relative bg-cyan-800 text-white *:col-start-1 *:row-start-1 group-disabled:opacity-50',
                        'after:absolute after:inset-0 after:rounded-full after:bg-black/5 after:opacity-0 after:transition-opacity group-hover:after:opacity-100',
                      )}
                    >
                      <AnimatePresence initial={false}>
                        <motion.span
                          key={button.icon}
                          aria-hidden
                          initial={buttonContentHidden}
                          animate={visible}
                          exit={buttonContentHidden}
                          transition={buttonContentTransition}
                          className="flex"
                        >
                          {buttonIcons[button.icon]}
                        </motion.span>
                      </AnimatePresence>
                    </span>
                  </button>
                </ComposerTooltip>
              </div>
            </Tooltip.Provider>
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}
