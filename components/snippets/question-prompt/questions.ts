type AnswerKey = 'type' | 'area' | 'bathrooms' | 'furnishing' | 'transport';
export type Answers = Partial<Record<AnswerKey, string>> & { others?: string };

export interface Choice {
  id: AnswerKey;
  title: string;
  options: string[];
}

export type Question =
  ({ kind: 'choice' } & Choice) | { kind: 'group'; title: string; fields: Choice[] };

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

export const phrases = [rent, jakarta, bedrooms];
export const sentence = ['I’m looking for ', rent, ' in ', jakarta, ', ', bedrooms, '.'];

export function article(word: string) {
  return /^[aeiou]/i.test(word) ? 'an' : 'a';
}

export const prefilled = sentence
  .map((part) => {
    if (typeof part === 'string') return part;
    return part.noun ? `${article(part.text)} ${part.text}` : part.text;
  })
  .join('');

export function answeredCount(question: Question, answers: Answers) {
  if (question.kind === 'choice') return answers[question.id] ? 1 : 0;
  const fields = question.fields.filter(({ id }) => answers[id]).length;
  return fields + (answers.others?.trim() ? 1 : 0);
}

// An answered choice takes the phrase's place; a group keeps its words and shows a count.
export function shownText({ text, question, noun }: Phrase, answers: Answers) {
  const answer = question.kind === 'choice' ? answers[question.id] : undefined;
  if (!answer) return text;
  return noun ? answer.charAt(0).toLowerCase() + answer.slice(1) : answer;
}
