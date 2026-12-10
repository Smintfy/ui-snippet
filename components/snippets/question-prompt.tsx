'use client';

import {
  type ComponentProps,
  type Dispatch,
  Fragment,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  type RefObject,
  useEffect,
  useId,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
} from 'react';
import { AnimatePresence, motion, MotionConfig, useIsPresent, type Variants } from 'motion/react';
import { ArrowUp, CornerDownLeft, Paperclip, Square } from 'lucide-react';
import { TextShimmer } from '@/components/ui/text-shimmer';
import { Tooltip } from '@base-ui/react/tooltip';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

type AnswerKey = 'type' | 'area' | 'bathrooms' | 'furnishing' | 'transport';
type Answers = Partial<Record<AnswerKey, string>> & { others?: string };

interface Choice {
  id: AnswerKey;
  title: string;
  options: string[];
}

type Question = ({ kind: 'choice' } & Choice) | { kind: 'group'; title: string; fields: Choice[] };

interface Phrase {
  text: string;
  question: Question;
  // A common noun: the sentence gives it an article, and an answer reads in lowercase.
  noun?: boolean;
}

const rent: Phrase = {
  text: 'rent',
  noun: true,
  question: {
    kind: 'choice',
    id: 'type',
    title: 'What kind of place are you looking for?',
    options: ['Apartment', 'House', 'Kost (boarding room)'],
  },
};

const jakarta: Phrase = {
  text: 'jakarta',
  question: {
    kind: 'choice',
    id: 'area',
    title: 'Which area of Jakarta?',
    options: ['Central Jakarta', 'North Jakarta', 'South Jakarta', 'East Jakarta', 'West Jakarta'],
  },
};

const bedrooms: Phrase = {
  text: '2 bedrooms',
  question: {
    kind: 'group',
    title: 'Any other specifications?',
    fields: [
      { id: 'bathrooms', title: 'Number of bathrooms', options: ['1', '2', '3 or more'] },
      {
        id: 'furnishing',
        title: 'Furnishing',
        options: ['Fully furnished', 'Semi-furnished', 'Unfurnished'],
      },
      {
        id: 'transport',
        title: 'Near public transport',
        options: ['MRT or KRL station', 'TransJakarta stop', 'Not needed'],
      },
    ],
  },
};

const phrases = [rent, jakarta, bedrooms];
const sentence = ['I’m looking for ', rent, ' in ', jakarta, ', ', bedrooms, '.'];

function article(word: string) {
  return /^[aeiou]/i.test(word) ? 'an' : 'a';
}

const prefilled = sentence
  .map((part) => {
    if (typeof part === 'string') return part;
    return part.noun ? `${article(part.text)} ${part.text}` : part.text;
  })
  .join('');

function answeredCount(question: Question, answers: Answers) {
  if (question.kind === 'choice') return answers[question.id] ? 1 : 0;
  const fields = question.fields.filter(({ id }) => answers[id]).length;
  return fields + (answers.others?.trim() ? 1 : 0);
}

// An answered choice takes the phrase's place; a group keeps its words and shows a count.
function shownText({ text, question, noun }: Phrase, answers: Answers) {
  const answer = question.kind === 'choice' ? answers[question.id] : undefined;
  if (!answer) return text;
  return noun ? answer.charAt(0).toLowerCase() + answer.slice(1) : answer;
}

interface Asking {
  status: 'asking';
  phrase: number;
  field: number | null;
  focusRow: number;
  answers: Answers;
}

type State =
  // refilled: the demo put the message back after sending it.
  | { status: 'idle'; refilled?: boolean }
  | { status: 'processing' }
  | { status: 'highlighted' }
  | Asking
  // The menu was closed with the phrases still highlighted; a phrase click reopens it.
  | { status: 'reviewing'; answers: Answers }
  | { status: 'sent' };

type Action =
  | { type: 'send' }
  | { type: 'processed' }
  | { type: 'ask'; phrase: number }
  | { type: 'step'; by: 1 | -1 }
  | { type: 'openField'; field: number | null }
  | { type: 'dismiss' }
  | { type: 'answer'; value: string }
  | { type: 'setOthers'; value: string }
  | { type: 'submit' }
  | { type: 'refill' }
  | { type: 'reset' };

const timedTransitions: Partial<Record<State['status'], { delay: number; action: Action }>> = {
  processing: { delay: 1000, action: { type: 'processed' } },
  highlighted: { delay: 700, action: { type: 'ask', phrase: 0 } },
  sent: { delay: 1000, action: { type: 'refill' } },
};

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

function answerRow({ id, options }: Choice, answers: Answers) {
  const answer = answers[id];
  if (!answer) return 0;
  const optionRow = options.indexOf(answer);
  const customAnswerRow = options.length;
  return optionRow === -1 ? customAnswerRow : optionRow;
}

function ask(phrase: number, answers: Answers): Asking {
  const { question } = phrases[phrase];
  const focusRow = question.kind === 'choice' ? answerRow(question, answers) : 0;
  return { status: 'asking', phrase, field: null, focusRow, answers };
}

// Look only ahead, so a question skipped on the way doesn't come back after the next answer.
function nextPhrase(answers: Answers, after: number) {
  const unanswered = phrases.findIndex(
    ({ question }, index) => index > after && question.kind === 'choice' && !answers[question.id],
  );
  return unanswered === -1
    ? phrases.findIndex(({ question }) => question.kind === 'group')
    : unanswered;
}

function answering(state: Asking, action: Action): State {
  const { question } = phrases[state.phrase];
  switch (action.type) {
    case 'ask':
      return ask(action.phrase, state.answers);
    case 'step': {
      if (state.field !== null && action.by === -1) {
        return answering(state, { type: 'openField', field: null });
      }
      const phrase = state.phrase + action.by;
      return phrase in phrases ? ask(phrase, state.answers) : state;
    }
    case 'openField': {
      if (question.kind !== 'group') return state;
      const focusRow =
        action.field === null
          ? (state.field ?? 0)
          : answerRow(question.fields[action.field], state.answers);
      return { ...state, field: action.field, focusRow };
    }
    case 'answer': {
      if (question.kind === 'choice') {
        const answers = { ...state.answers, [question.id]: action.value };
        return ask(nextPhrase(answers, state.phrase), answers);
      }
      if (state.field === null) return state;
      const { id } = question.fields[state.field];
      return {
        ...state,
        field: null,
        focusRow: state.field + 1,
        answers: { ...state.answers, [id]: action.value },
      };
    }
    case 'dismiss':
      return state.field === null
        ? { status: 'reviewing', answers: state.answers }
        : answering(state, { type: 'openField', field: null });
    case 'setOthers':
      return { ...state, answers: { ...state.answers, others: action.value } };
    case 'submit':
      return { status: 'sent' };
    default:
      return state;
  }
}

function reducer(state: State, action: Action): State {
  if (action.type === 'reset') return { status: 'idle' };
  switch (state.status) {
    case 'idle':
      return action.type === 'send' ? { status: 'processing' } : state;
    case 'processing':
      return action.type === 'processed' ? { status: 'highlighted' } : state;
    case 'highlighted':
      return action.type === 'ask' ? ask(action.phrase, {}) : state;
    case 'asking':
      return answering(state, action);
    case 'reviewing':
      if (action.type === 'ask') return ask(action.phrase, state.answers);
      return action.type === 'submit' ? { status: 'sent' } : state;
    case 'sent':
      return action.type === 'refill' ? { status: 'idle', refilled: true } : state;
  }
}

const visible = { opacity: 1, scale: 1, filter: 'blur(0px)' };
// The face scales on press while the button around it keeps its full hitbox.
const buttonFaceClass =
  'grid size-full place-items-center rounded-full transition-[scale,color,opacity] duration-150 ease-out group-active:scale-95';

const buttonContentHidden = { opacity: 0, scale: 0.6, filter: 'blur(2.5px)' };
const buttonContentTransition = { type: 'spring', bounce: 0, duration: 0.2 } as const;

const menuHidden = { opacity: 0, scale: 0.9, filter: 'blur(2px)' };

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

function QuestionMenu({ state, dispatch }: { state: Asking; dispatch: Dispatch<Action> }) {
  const { question } = phrases[state.phrase];
  const shared = { answers: state.answers, focusRow: state.focusRow, dispatch };
  // A new key per question remounts the menu, so it resets its own answer input and focus.
  const menuKey = `${state.phrase}-${state.field}`;

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const by = questionSteps[event.key];
    // Inside an input the left and right arrows move the caret.
    if (!by || event.target instanceof HTMLInputElement) return;
    event.preventDefault();
    dispatch({ type: 'step', by });
  }

  return (
    <motion.div
      initial={menuHidden}
      animate={visible}
      exit={menuHidden}
      onKeyDown={onKeyDown}
      className="absolute inset-x-0 bottom-full mb-3.5 origin-bottom rounded-xl bg-white p-2 text-sm shadow-[0_0_0_1px_rgba(0,0,0,0.06),0_8px_16px_-4px_rgba(0,0,0,0.06),0_2px_4px_-1px_rgba(0,0,0,0.04)]"
    >
      {question.kind === 'choice' ? (
        <ChoiceMenu key={menuKey} choice={question} {...shared} />
      ) : state.field === null ? (
        <GroupMenu key={menuKey} group={question} {...shared} />
      ) : (
        <ChoiceMenu key={menuKey} choice={question.fields[state.field]} {...shared} />
      )}
    </motion.div>
  );
}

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
              'rounded-[3px] box-decoration-clone px-px py-px transition-colors',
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

const textFaded = { opacity: 0 };
const textCleared = { opacity: 0, scale: 0.98, filter: 'blur(2px)' };
// The same message cross-fades in place between states; clearing and refilling it enters and
// leaves like everything else.
const composerTextVariants: Variants = {
  visible,
  hidden: (clearing: boolean) => (clearing ? textCleared : textFaded),
};

function ComposerText({ clearing, children }: { clearing: boolean; children: ReactNode }) {
  const isPresent = useIsPresent();
  return (
    <motion.div
      data-present={isPresent}
      aria-hidden={!isPresent}
      custom={clearing}
      variants={composerTextVariants}
      initial="hidden"
      animate="visible"
      exit="hidden"
      className="origin-left"
    >
      {children}
    </motion.div>
  );
}

function textOffset(layer: Element, selection: Selection) {
  const range = document.createRange();
  range.selectNodeContents(layer);
  range.setEnd(selection.focusNode!, selection.focusOffset);
  return range.toString().length;
}

// The caret can't sit inside a phrase button, so an offset there snaps to its nearer edge.
function caretPoint(layer: Element, offset: number): [Node, number] {
  const walker = document.createTreeWalker(layer, NodeFilter.SHOW_TEXT);
  let remaining = offset;
  while (walker.nextNode()) {
    const text = walker.currentNode as Text;
    if (remaining <= text.length) {
      const locked = text.parentElement?.closest('[contenteditable=false]');
      if (!locked) return [text, remaining];
      const after = remaining * 2 > text.length;
      const neighbor = after ? locked.nextSibling : locked.previousSibling;
      if (neighbor instanceof Text) return [neighbor, after ? 0 : neighbor.length];
      const index = [...locked.parentNode!.childNodes].indexOf(locked);
      return [locked.parentNode!, index + (after ? 1 : 0)];
    }
    remaining -= text.length;
  }
  return [layer, layer.childNodes.length];
}

function LockedInput({
  ref,
  contentKey,
  onEnter,
  children,
}: {
  ref: RefObject<HTMLDivElement | null>;
  contentKey: string;
  onEnter: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    const input = ref.current!;
    const blockEdit = (event: InputEvent) => event.preventDefault();
    input.addEventListener('beforeinput', blockEdit);
    return () => input.removeEventListener('beforeinput', blockEdit);
  }, [ref]);

  // Removing the old layer once it has faded out would drop the caret to the start, so move it
  // into the new layer right away: at the same character, or at the end when the message refills.
  useLayoutEffect(() => {
    const input = ref.current!;
    const selection = getSelection();
    if (document.activeElement !== input || !selection?.focusNode) return;
    const layer = input.querySelector('[data-present=true]');
    if (!layer) {
      selection.collapse(input, 0);
      return;
    }
    const { focusNode } = selection;
    const from = (focusNode instanceof Element ? focusNode : focusNode.parentElement)?.closest(
      '[data-present]',
    );
    if (from === layer) return;
    const offset = from ? textOffset(from, selection) : Infinity;
    selection.collapse(...caretPoint(layer, offset));
  }, [ref, contentKey]);

  return (
    <div
      ref={ref}
      contentEditable
      suppressContentEditableWarning
      role="textbox"
      aria-label="Message"
      aria-readonly
      inputMode="none"
      spellCheck={false}
      onKeyDown={(event) => {
        if (event.key !== 'Enter' || event.target !== event.currentTarget) return;
        event.preventDefault();
        onEnter();
      }}
      // IME composition writes to the DOM before beforeinput can be cancelled, so end it by blurring.
      onCompositionStart={(event) => event.currentTarget.blur()}
      className="grid min-h-12 cursor-text caret-neutral-900 outline-none *:col-start-1 *:row-start-1"
    >
      {children}
    </div>
  );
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
              'flex origin-(--transform-origin) items-center gap-1.5 rounded-md bg-neutral-900 px-2 py-1 text-xs text-white transition-[opacity,scale] duration-150 ease-out data-ending-style:scale-95 data-ending-style:opacity-0 data-instant:duration-0 data-starting-style:scale-95 data-starting-style:opacity-0',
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
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}
