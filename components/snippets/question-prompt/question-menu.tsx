import {
  type ComponentProps,
  type Dispatch,
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { AnimatePresence, motion, useIsPresent, type Variants } from 'motion/react';
import { type Answers, type Choice, type Question, phrases } from './questions';
import type { Action, Asking } from './machine';
import { cn } from '@/lib/utils';

const visible = { opacity: 1, scale: 1, filter: 'blur(0px)' };
const menuHidden = { opacity: 0, scale: 0.9, filter: 'blur(2px)' };
const menuTransition = { type: 'spring', bounce: 0, duration: 0.25 } as const;
// Closing outpaces opening, so Escape feels instant.
const menuExit = {
  ...menuHidden,
  transition: { type: 'spring', bounce: 0, duration: 0.15 },
} as const;
type Direction = 1 | -1;
type MenuPlace = Pick<Asking, 'phrase' | 'field'>;

// Phrases run in order, and a group's own menu comes before its fields.
function travel(from: MenuPlace, to: MenuPlace): Direction {
  if (to.phrase !== from.phrase) return to.phrase > from.phrase ? 1 : -1;
  return (to.field ?? -1) > (from.field ?? -1) ? 1 : -1;
}

// A new question slides a little in the direction of travel: forward comes in from the right.
const contentSlide = 20;
const contentVariants: Variants = {
  enter: (direction: Direction) => ({
    opacity: 0,
    scale: 0.98,
    filter: 'blur(4px)',
    x: contentSlide * direction,
  }),
  shown: { opacity: 1, scale: 1, filter: 'blur(0px)', x: 0 },
  exit: (direction: Direction) => ({
    opacity: 0,
    scale: 0.98,
    filter: 'blur(4px)',
    x: -contentSlide * direction,
  }),
};

const rowSteps: Record<string, number> = { ArrowDown: 1, ArrowUp: -1 };
const questionSteps: Record<string, 1 | -1> = { ArrowLeft: -1, ArrowRight: 1 };
// How long a digit-picked row shows as focused before the menu moves on.
const shortcutPickDelay = 200;

function MenuPanel({
  title,
  focusRow,
  children,
}: {
  title: string;
  focusRow: number;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const isPresent = useIsPresent();
  const pickTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // A pending digit pick belongs to this panel; drop it once the panel starts leaving.
  useEffect(() => () => clearTimeout(pickTimer.current), [isPresent]);

  useEffect(() => {
    if (!isPresent) return;
    const panel = ref.current!;
    const focused = document.activeElement;
    // The first menu opens on a timer; don't pull focus from whatever the reader moved on to.
    const focusIsElsewhere =
      focused && !focused.contains(panel) && !panel.closest('[data-composer]')?.contains(focused);
    if (focusIsElsewhere) return;
    panel.querySelectorAll<HTMLElement>('button, input')[focusRow].focus({ preventScroll: true });
  }, [focusRow, isPresent]);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const rows = [...event.currentTarget.querySelectorAll<HTMLElement>('button, input')];
    const step = rowSteps[event.key];
    if (step) {
      event.preventDefault();
      const current = rows.findIndex((row) => row === document.activeElement);
      rows[Math.min(Math.max(current + step, 0), rows.length - 1)].focus({ preventScroll: true });
      return;
    }
    const typing = event.target instanceof HTMLInputElement;
    const shortcut = rows[Number(event.key) - 1];
    if (typing || !shortcut || event.metaKey || event.ctrlKey || event.altKey) return;
    // Cancelling the keydown also keeps the digit out of the input it focuses.
    event.preventDefault();
    shortcut.focus({ preventScroll: true });
    clearTimeout(pickTimer.current);
    if (shortcut instanceof HTMLButtonElement) {
      pickTimer.current = setTimeout(() => shortcut.click(), shortcutPickDelay);
    }
  }

  return (
    <div
      ref={ref}
      role="group"
      aria-labelledby={titleId}
      inert={!isPresent}
      onKeyDown={onKeyDown}
      className="flex flex-col gap-px"
    >
      <p id={titleId} className="flex h-7 items-center px-1.5 text-[13px] text-neutral-500">
        {title}
      </p>
      {children}
    </div>
  );
}

const menuRowClass =
  'group flex h-8 items-center gap-2 rounded-md px-1.5 outline-none focus-within:bg-cyan-600/5';

function RowNumber({ number }: { number: number }) {
  return (
    <span
      aria-hidden
      className="grid size-5 shrink-0 place-items-center rounded-[4px] bg-[#f4f4f4] text-xs text-neutral-500 tabular-nums group-focus-within:bg-cyan-800 group-focus-within:text-white"
    >
      {number}
    </span>
  );
}

function MenuRow({
  number,
  onClick,
  children,
}: {
  number: number;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-keyshortcuts={String(number)}
      onClick={onClick}
      onPointerMove={(event) => event.currentTarget.focus({ preventScroll: true })}
      className={cn(menuRowClass, 'cursor-pointer text-left select-none focus:text-cyan-800')}
    >
      <RowNumber number={number} />
      {children}
    </button>
  );
}

function MenuInput({ number, ...props }: { number: number } & ComponentProps<'input'>) {
  return (
    <label className={cn(menuRowClass, 'cursor-text')}>
      <RowNumber number={number} />
      <input
        aria-keyshortcuts={String(number)}
        className="h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-neutral-400"
        {...props}
      />
    </label>
  );
}

function consumeEnter(event: KeyboardEvent<HTMLInputElement>) {
  if (event.key !== 'Enter' || event.nativeEvent.isComposing) return false;
  // Answering moves focus onto a row, and the Enter's keypress would then click that row.
  event.preventDefault();
  return true;
}

function ChoiceMenu({
  choice,
  answers,
  focusRow,
  dispatch,
}: {
  choice: Choice;
  answers: Answers;
  focusRow: number;
  dispatch: Dispatch<Action>;
}) {
  const answer = answers[choice.id];
  const [custom, setCustom] = useState(answer && !choice.options.includes(answer) ? answer : '');

  return (
    <MenuPanel title={choice.title} focusRow={focusRow}>
      {choice.options.map((option, index) => (
        <MenuRow
          key={option}
          number={index + 1}
          onClick={() => dispatch({ type: 'answer', value: option })}
        >
          {option}
        </MenuRow>
      ))}
      <MenuInput
        number={choice.options.length + 1}
        value={custom}
        onChange={(event) => setCustom(event.target.value)}
        onKeyDown={(event) => {
          if (consumeEnter(event) && custom.trim())
            dispatch({ type: 'answer', value: custom.trim() });
        }}
        placeholder="Enter your own answer…"
        aria-label="Your own answer"
      />
    </MenuPanel>
  );
}

function GroupMenu({
  group,
  answers,
  focusRow,
  dispatch,
}: {
  group: Extract<Question, { kind: 'group' }>;
  answers: Answers;
  focusRow: number;
  dispatch: Dispatch<Action>;
}) {
  return (
    <MenuPanel title={group.title} focusRow={focusRow}>
      {group.fields.map((field, index) => (
        <MenuRow
          key={field.id}
          number={index + 1}
          onClick={() => dispatch({ type: 'openField', field: index })}
        >
          <span className="truncate">{field.title}</span>
          <span className="ml-auto max-w-40 shrink-0 truncate pl-4 text-neutral-500">
            {answers[field.id]}
          </span>
        </MenuRow>
      ))}
      <MenuInput
        number={group.fields.length + 1}
        value={answers.others ?? ''}
        onChange={(event) => dispatch({ type: 'setOthers', value: event.target.value })}
        onKeyDown={(event) => {
          if (consumeEnter(event)) dispatch({ type: 'submit' });
        }}
        placeholder="Others…"
        aria-label="Other specifications"
      />
    </MenuPanel>
  );
}

export function QuestionMenu({ state, dispatch }: { state: Asking; dispatch: Dispatch<Action> }) {
  const { question } = phrases[state.phrase];
  const shared = { answers: state.answers, focusRow: state.focusRow, dispatch };
  // A new key per question remounts the content, so it resets its own answer input and focus.
  const menuKey = `${state.phrase}-${state.field}`;
  const ref = useRef<HTMLDivElement>(null);
  // The panels inside see the content's presence, so the closing menu goes inert here.
  const isPresent = useIsPresent();
  const { phrase, field } = state;
  const [shown, setShown] = useState({ phrase, field, direction: 1 as Direction });
  if (shown.phrase !== phrase || shown.field !== field) {
    setShown({ phrase, field, direction: travel(shown, state) });
  }

  // Grow out of the phrase being asked about, and shrink back into it.
  useLayoutEffect(() => {
    const menu = ref.current!;
    const composer = menu.closest('[data-composer]')!;
    const phrase = composer.querySelector('[data-present=true] button[aria-expanded=true]');
    if (!phrase) return;
    const { left, width } = phrase.getBoundingClientRect();
    // offsetLeft ignores the menu's own scale, unlike its bounding box.
    const menuLeft = composer.getBoundingClientRect().left + menu.offsetLeft;
    menu.style.transformOrigin = `${left + width / 2 - menuLeft}px 100%`;
  }, [state.phrase]);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const by = questionSteps[event.key];
    // Inside an input the left and right arrows move the caret.
    if (!by || event.target instanceof HTMLInputElement) return;
    event.preventDefault();
    dispatch({ type: 'step', by });
  }

  return (
    <motion.div
      ref={ref}
      initial={menuHidden}
      animate={visible}
      exit={menuExit}
      transition={menuTransition}
      inert={!isPresent}
      onKeyDown={onKeyDown}
      // overflow-hidden keeps taller leaving content inside the card, which takes the new height at once.
      className="absolute inset-x-0 bottom-full mb-3.5 origin-bottom overflow-hidden rounded-xl bg-white p-2 text-sm shadow-[0_0_0_1px_rgba(0,0,0,0.06),0_8px_16px_-4px_rgba(0,0,0,0.06),0_2px_4px_-1px_rgba(0,0,0,0.04)]"
    >
      {/* The leaving content takes the new direction through custom, since it gets no new props. */}
      <AnimatePresence initial={false} mode="popLayout" custom={shown.direction}>
        <motion.div
          key={menuKey}
          custom={shown.direction}
          variants={contentVariants}
          initial="enter"
          animate="shown"
          exit="exit"
        >
          {question.kind === 'choice' ? (
            <ChoiceMenu choice={question} {...shared} />
          ) : state.field === null ? (
            <GroupMenu group={question} {...shared} />
          ) : (
            <ChoiceMenu choice={question.fields[state.field]} {...shared} />
          )}
        </motion.div>
      </AnimatePresence>
    </motion.div>
  );
}
