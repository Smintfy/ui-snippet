import { type Answers, type Choice, phrases } from './questions';

export interface Asking {
  status: 'asking';
  phrase: number;
  field: number | null;
  focusRow: number;
  answers: Answers;
}

export type State =
  // refilled: the demo put the message back after sending it.
  | { status: 'idle'; refilled?: boolean }
  | { status: 'processing' }
  | { status: 'highlighted' }
  | Asking
  // The menu was closed with the phrases still highlighted; a phrase click reopens it.
  | { status: 'reviewing'; answers: Answers }
  | { status: 'sent' };

export type Action =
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

export const timedTransitions: Partial<Record<State['status'], { delay: number; action: Action }>> =
  {
    processing: { delay: 1000, action: { type: 'processed' } },
    highlighted: { delay: 700, action: { type: 'ask', phrase: 0 } },
    sent: { delay: 1000, action: { type: 'refill' } },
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

export function reducer(state: State, action: Action): State {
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
