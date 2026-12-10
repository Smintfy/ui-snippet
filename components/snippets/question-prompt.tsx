'use client';

import {
  type Dispatch,
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useId,
  useReducer,
  useRef,
  useState,
} from 'react';
import { AnimatePresence, motion, MotionConfig, useIsPresent } from 'motion/react';
import { Paperclip, RotateCcw, Square } from 'lucide-react';
import { TextShimmer } from '@/components/ui/text-shimmer';
import useMeasure from '@/hooks/use-measure';
import { cn } from '@/lib/utils';

type AnswerKey = 'type' | 'area' | 'bathrooms' | 'kitchen' | 'transport';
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
}

const rent: Phrase = {
  text: 'rent',
  question: {
    kind: 'choice',
    id: 'type',
    title: 'What kind of rent are you looking for?',
    options: ['Apartment', 'House', 'Shared / Kost'],
  },
};

const jakarta: Phrase = {
  text: 'jakarta',
  question: {
    kind: 'choice',
    id: 'area',
    title: 'Which area of Jakarta?',
    options: ['South Jakarta', 'East Jakarta', 'West Jakarta'],
  },
};

const bedrooms: Phrase = {
  text: '2 bedrooms',
  question: {
    kind: 'group',
    title: 'Any other specifications?',
    fields: [
      { id: 'bathrooms', title: 'Number of bathrooms', options: ['1', '2', '3'] },
      {
        id: 'kitchen',
        title: 'Kitchen specifications',
        options: ['Microwave, Electric stove', 'Gas stove, Oven', 'Full kitchen'],
      },
      {
        id: 'transport',
        title: 'Close to public transportation?',
        options: ['Yes', 'Near a train station', 'Near a bus stop'],
      },
    ],
  },
};

const phrases = [rent, jakarta, bedrooms];
const sentence = ['I’m looking for a ', rent, ' in ', jakarta, ', ', bedrooms, '.'];
const prefilled = sentence.map((part) => (typeof part === 'string' ? part : part.text)).join('');

interface Asking {
  status: 'asking';
  phrase: number;
  field: number | null;
  focusRow: number;
  answers: Answers;
}

type State =
  | { status: 'idle' }
  | { status: 'processing' }
  | { status: 'highlighted' }
  | Asking
  | { status: 'sent'; answers: Answers };

type Action =
  | { type: 'send' }
  | { type: 'processed' }
  | { type: 'ask'; phrase: number }
  | { type: 'openField'; field: number | null }
  | { type: 'answer'; value: string }
  | { type: 'setOthers'; value: string }
  | { type: 'submit' }
  | { type: 'reset' };

const timedTransitions: Partial<Record<State['status'], { delay: number; action: Action }>> = {
  processing: { delay: 1000, action: { type: 'processed' } },
  highlighted: { delay: 700, action: { type: 'ask', phrase: 0 } },
};

interface ComposerButton {
  label: string;
  action: Action;
  icon?: ReactNode;
  tone: 'primary' | 'quiet';
}

const stopButton: ComposerButton = {
  label: 'Stop',
  action: { type: 'reset' },
  icon: <Square className="size-4 fill-current" />,
  tone: 'primary',
};

const composerButtons: Record<State['status'], ComposerButton> = {
  idle: { label: 'Send', action: { type: 'send' }, tone: 'primary' },
  processing: stopButton,
  highlighted: stopButton,
  asking: { label: 'Send now', action: { type: 'submit' }, tone: 'primary' },
  sent: {
    label: 'Replay',
    action: { type: 'reset' },
    icon: <RotateCcw className="size-4" />,
    tone: 'quiet',
  },
};

const announcements: Partial<Record<State['status'], string>> = {
  processing: 'Processing',
  sent: 'Message sent',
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

function nextPhrase(answers: Answers) {
  const unanswered = phrases.findIndex(
    ({ question }) => question.kind === 'choice' && !answers[question.id],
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
        return ask(nextPhrase(answers), answers);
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
    case 'setOthers':
      return { ...state, answers: { ...state.answers, others: action.value } };
    case 'submit':
      return { status: 'sent', answers: state.answers };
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
    case 'sent':
      return state;
  }
}

function composeMessage(answers: Answers) {
  const answeredSpecs = [
    answers.bathrooms &&
      `${answers.bathrooms} ${answers.bathrooms === '1' ? 'bathroom' : 'bathrooms'}`,
    answers.kitchen?.toLowerCase().replace(', ', ' and '),
    answers.transport &&
      (answers.transport === 'Yes'
        ? 'close to public transportation'
        : answers.transport.toLowerCase()),
    answers.others?.trim(),
  ].filter(Boolean);
  if (!answers.type && !answers.area && answeredSpecs.length === 0) {
    return { intro: prefilled, specs: [] };
  }
  const kind = answers.type?.toLowerCase() ?? rent.text;
  const intro = `I’m looking for ${/^[aeiou]/.test(kind) ? 'an' : 'a'} ${kind} in ${answers.area ?? jakarta.text}.`;
  return { intro, specs: [bedrooms.text, ...answeredSpecs] };
}

const visible = { opacity: 1, scale: 1, filter: 'blur(0px)' };
const buttonContentHidden = { opacity: 0, scale: 0.95, filter: 'blur(2.5px)' };

function ButtonContent({ id, content }: { id: string; content: ReactNode }) {
  const ref = useRef(null);
  const { width } = useMeasure({ ref });

  return (
    <motion.span
      aria-hidden
      animate={{ width: width || 'auto' }}
      className="grid grid-cols-[100%] items-center justify-items-center"
    >
      <span ref={ref} className="invisible col-start-1 row-start-1 flex w-max">
        {content}
      </span>
      <AnimatePresence initial={false}>
        <motion.span
          key={id}
          initial={buttonContentHidden}
          animate={visible}
          exit={buttonContentHidden}
          className="col-start-1 row-start-1 flex w-max"
        >
          {content}
        </motion.span>
      </AnimatePresence>
    </motion.span>
  );
}
const menuHidden = { opacity: 0, scale: 0.95, filter: 'blur(2px)' };
const menuContentHidden = { opacity: 0, scale: 0.98, filter: 'blur(2px)' };
const messageHidden = { opacity: 0, scale: 0.95, filter: 'blur(2px)' };

const arrowSteps: Record<string, number> = { ArrowDown: 1, ArrowUp: -1 };

function MenuPanel({
  title,
  focusRow,
  onBack,
  children,
}: {
  title: string;
  focusRow: number;
  onBack?: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const isPresent = useIsPresent();

  // isPresent is a dependency because reopening a panel before its exit finishes revives it
  // instead of remounting it.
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
    if (event.key === 'Escape') {
      onBack?.();
      return;
    }
    const step = arrowSteps[event.key];
    if (!step) return;
    event.preventDefault();
    const rows = [...event.currentTarget.querySelectorAll<HTMLElement>('button, input')];
    const current = rows.findIndex((row) => row === document.activeElement);
    rows[Math.min(Math.max(current + step, 0), rows.length - 1)].focus({ preventScroll: true });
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

function MenuRow({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      onPointerMove={(event) => event.currentTarget.focus({ preventScroll: true })}
      className="flex h-8 cursor-pointer items-center rounded-md px-1.5 text-left outline-none select-none focus:bg-[#f4f4f4]"
    >
      {children}
    </button>
  );
}

const menuInputClass =
  'h-8 rounded-md bg-transparent px-1.5 outline-none placeholder:text-neutral-400';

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
  onBack,
}: {
  choice: Choice;
  answers: Answers;
  focusRow: number;
  dispatch: Dispatch<Action>;
  onBack?: () => void;
}) {
  const answer = answers[choice.id];
  const [custom, setCustom] = useState(answer && !choice.options.includes(answer) ? answer : '');

  return (
    <MenuPanel title={choice.title} focusRow={focusRow} onBack={onBack}>
      {choice.options.map((option) => (
        <MenuRow key={option} onClick={() => dispatch({ type: 'answer', value: option })}>
          {option}
        </MenuRow>
      ))}
      <input
        value={custom}
        onChange={(event) => setCustom(event.target.value)}
        onKeyDown={(event) => {
          if (consumeEnter(event) && custom.trim())
            dispatch({ type: 'answer', value: custom.trim() });
        }}
        placeholder="Enter your own answer…"
        aria-label="Your own answer"
        className={menuInputClass}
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
        <MenuRow key={field.id} onClick={() => dispatch({ type: 'openField', field: index })}>
          <span className="truncate">{field.title}</span>
          <span className="ml-auto max-w-40 shrink-0 truncate pl-4 text-neutral-500">
            {answers[field.id]}
          </span>
        </MenuRow>
      ))}
      <input
        value={answers.others ?? ''}
        onChange={(event) => dispatch({ type: 'setOthers', value: event.target.value })}
        onKeyDown={(event) => {
          if (consumeEnter(event)) dispatch({ type: 'submit' });
        }}
        placeholder="Others…"
        aria-label="Other specifications"
        className={menuInputClass}
      />
    </MenuPanel>
  );
}

function QuestionMenu({ state, dispatch }: { state: Asking; dispatch: Dispatch<Action> }) {
  const { question } = phrases[state.phrase];
  const shared = { answers: state.answers, focusRow: state.focusRow, dispatch };

  return (
    <motion.div
      initial={menuHidden}
      animate={visible}
      exit={menuHidden}
      className="absolute inset-x-0 bottom-full mb-3.5 origin-bottom rounded-xl bg-white p-2 text-sm shadow-[0_0_0_1px_rgba(0,0,0,0.06),0_8px_16px_-4px_rgba(0,0,0,0.06),0_2px_4px_-1px_rgba(0,0,0,0.04)]"
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div
          key={`${state.phrase}-${state.field}`}
          initial={menuContentHidden}
          animate={visible}
          exit={menuContentHidden}
        >
          {question.kind === 'choice' ? (
            <ChoiceMenu choice={question} {...shared} />
          ) : state.field === null ? (
            <GroupMenu group={question} {...shared} />
          ) : (
            <ChoiceMenu
              choice={question.fields[state.field]}
              onBack={() => dispatch({ type: 'openField', field: null })}
              {...shared}
            />
          )}
        </motion.div>
      </AnimatePresence>
    </motion.div>
  );
}

function Sentence({
  activePhrase,
  dispatch,
}: {
  activePhrase: number | null;
  dispatch: Dispatch<Action>;
}) {
  return sentence.map((part) => {
    if (typeof part === 'string') return part;
    const index = phrases.indexOf(part);
    const active = index === activePhrase;
    return (
      <button
        key={part.text}
        type="button"
        aria-expanded={active}
        onClick={() => dispatch({ type: 'ask', phrase: index })}
        className="-mx-px cursor-pointer rounded-[3px] select-none"
      >
        <span
          className={cn(
            'rounded-[3px] box-decoration-clone px-px py-px transition-colors',
            active ? 'bg-cyan-800 text-white' : 'bg-cyan-600/10 text-cyan-800',
          )}
        >
          {part.text}
        </span>
      </button>
    );
  });
}

function composerText(state: State, dispatch: Dispatch<Action>): { key: string; text: ReactNode } {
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
      return { key: 'phrases', text: <Sentence activePhrase={null} dispatch={dispatch} /> };
    case 'asking':
      return { key: 'phrases', text: <Sentence activePhrase={state.phrase} dispatch={dispatch} /> };
    case 'sent':
      return { key: 'empty', text: <span className="text-neutral-400">Ask anything…</span> };
  }
}

export function QuestionPrompt() {
  const [state, dispatch] = useReducer(reducer, { status: 'idle' });

  useEffect(() => {
    const transition = timedTransitions[state.status];
    if (!transition) return;
    const timer = setTimeout(() => dispatch(transition.action), transition.delay);
    return () => clearTimeout(timer);
  }, [state.status]);

  const button = composerButtons[state.status];
  const message = state.status === 'sent' ? composeMessage(state.answers) : null;
  const composer = composerText(state, dispatch);

  return (
    <MotionConfig transition={{ type: 'spring', bounce: 0, duration: 0.3 }} reducedMotion="user">
      <div className="flex h-100 w-full max-w-md flex-col text-neutral-900">
        <p aria-live="polite" className="sr-only">
          {announcements[state.status]}
        </p>
        <div className="flex min-h-0 flex-1 flex-col justify-end overflow-hidden">
          <AnimatePresence>
            {message && (
              <motion.div
                key="message"
                initial={messageHidden}
                animate={visible}
                exit={messageHidden}
                className="origin-bottom pb-8"
              >
                <p className="mb-2 pl-2 text-xs text-neutral-400">You</p>
                <div className="rounded-xl bg-[#f4f4f4] p-3.5 text-sm leading-6">
                  <p>{message.intro}</p>
                  {message.specs.length > 0 && (
                    <>
                      <p className="mt-6">Specifications:</p>
                      <ul className="list-disc pl-5.5">
                        {message.specs.map((spec, index) => (
                          <li key={index}>{spec}</li>
                        ))}
                      </ul>
                    </>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <div data-composer className="relative">
          <AnimatePresence>
            {state.status === 'asking' && (
              <QuestionMenu key="menu" state={state} dispatch={dispatch} />
            )}
          </AnimatePresence>
          <div className="rounded-xl bg-[#f4f4f4] p-3.5 text-[15px] leading-6">
            <div className="grid min-h-12 *:col-start-1 *:row-start-1">
              <AnimatePresence initial={false}>
                <motion.div
                  key={composer.key}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  {composer.text}
                </motion.div>
              </AnimatePresence>
            </div>
            <div className="mt-1.5 flex h-8 items-center justify-between">
              <button
                type="button"
                aria-label="Attach file"
                className="flex size-8 cursor-pointer items-center justify-center rounded-full bg-white text-neutral-500 select-none"
              >
                <Paperclip className="size-4 -rotate-45" />
              </button>
              <button
                type="button"
                aria-label={button.label}
                onClick={() => dispatch(button.action)}
                className={cn(
                  'flex h-8 cursor-pointer items-center rounded-full px-2 text-[13px] font-medium whitespace-nowrap transition-colors duration-300 select-none',
                  button.tone === 'primary'
                    ? 'bg-cyan-800 text-white'
                    : 'bg-white text-neutral-500',
                )}
              >
                <ButtonContent
                  id={button.label}
                  content={button.icon ?? <span className="px-1">{button.label}</span>}
                />
              </button>
            </div>
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}
