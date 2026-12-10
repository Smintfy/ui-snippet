import { FamilyStyleOTP } from './family-style-otp/family-style-otp';
import { QuestionPrompt } from './question-prompt/question-prompt';
import { ImagePreview } from './image-preview/image-preview';
import type { ComponentType, ReactNode } from 'react';
import { MultiStep } from './multi-step/multi-step';
import { FruitSpin } from './fruit-spin/fruit-spin';

export interface Snippet {
  slug: string;
  name: string;
  description: ReactNode;
  tags: string[];
  Component: ComponentType;
}

export const snippets: Snippet[] = [
  {
    slug: 'question-prompt',
    name: 'Question prompt',
    description: (
      <>
        An AI composer that turns a vague message into a specific one by asking about each ambiguous
        part.
      </>
    ),
    tags: ['react', 'motion', 'tailwind'],
    Component: QuestionPrompt,
  },
  {
    slug: 'image-preview',
    name: 'Image preview',
    description: (
      <>Interaction built using shared layout animations and Base UI dialog primitive.</>
    ),
    tags: ['react', 'base-ui', 'motion', 'tailwind'],
    Component: ImagePreview,
  },
  {
    slug: 'multi-step',
    name: 'Multi-step flow',
    description: (
      <>This is a multi-step component guiding users through a process or for an onboarding.</>
    ),
    tags: ['react', 'motion', 'tailwind'],
    Component: MultiStep,
  },
  {
    slug: 'family-style-otp',
    name: 'Family style OTP',
    description: (
      <>
        Recreating OTP component from{' '}
        <a
          href="https://x.com/benjitaylor/status/1900685689400029562"
          target="_blank"
          className="hover:text-primary underline"
        >
          Family
        </a>{' '}
        built on top of{' '}
        <a
          href="https://input-otp.rodz.dev"
          target="_blank"
          className="hover:text-primary underline"
        >
          otp-input
        </a>{' '}
        by guilhermerodz. And by the way, the correct code is {'"'}123456{'"'}.
      </>
    ),
    tags: ['react', 'motion', 'tailwind'],
    Component: FamilyStyleOTP,
  },
  {
    slug: 'fruit-spin',
    name: 'Fruit spin',
    description: (
      <>
        A playful fruit spin game component inspired by{' '}
        <a href="https://honk.me/" target="_blank" className="hover:text-primary underline">
          Honk
        </a>
        . And by the way, please don&apos;t gamble.
      </>
    ),
    tags: ['react', 'motion', 'tailwind'],
    Component: FruitSpin,
  },
];
