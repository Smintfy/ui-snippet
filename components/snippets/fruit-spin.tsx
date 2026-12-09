'use client';

import { motion, animate, useMotionValue, useTransform } from 'motion/react';
import { TextShimmer } from '@/components/ui/text-shimmer';
import { useRef, useState, JSX } from 'react';
import { cn } from '@/lib/utils';

interface Fruit {
  emoji: string;
  color: string;
}

const fruits: Fruit[] = [
  {
    emoji: '🍒',
    color: '#00BC7D',
  },
  {
    emoji: '🍌',
    color: '#615FFF',
  },
  {
    emoji: '🫐',
    color: '#FE9A00',
  },
  {
    emoji: '🍇',
    color: '#FFDF20',
  },
  {
    emoji: '🥝',
    color: '#FB2C36',
  },
];

const SPIN_CYCLES = 24;
const PADDING_CYCLES = 2;
const TOTAL_CYCLES = SPIN_CYCLES + PADDING_CYCLES;
const LANDING_CYCLE = 20;
const extendedFruits = Array.from({ length: TOTAL_CYCLES }, () => fruits).flat();

// An 80px tile plus the 8px gap between tiles.
const TILE_PITCH = 88;

const TILE_CLASS = 'flex h-[80px] w-[80px] items-center justify-center rounded-[20px] text-3xl';

const FRUIT_STYLE = {
  willChange: 'transform',
  backfaceVisibility: 'hidden',
  WebkitFontSmoothing: 'antialiased',
  transform: 'translateZ(0)',
} as const;

const BUTTON_STYLES = {
  spinning: { backgroundColor: '#b3b3b3', color: '#ffffff' },
  atEnd: { backgroundColor: '#2DA9FF', color: '#ffffff' },
  default: { backgroundColor: '#ffffff', color: '#2DA9FF' },
} as const;

const DEFAULT_BORDER_COLOR = '#eaeaea';

const SPRING = { type: 'spring', bounce: 0.2, duration: 0.45 } as const;

function ArrowPathRightFilled(props: JSX.IntrinsicElements['svg']) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
    >
      <path
        d="M15.4603 4.41523C14.4833 3.60108 13 4.2958 13 5.56756V8.00004H6C3.79086 8.00004 2 9.7909 2 12C2 14.2092 3.79086 16 6 16H13V18.4325C13 19.7043 14.4833 20.399 15.4603 19.5849L22.2574 13.9206C23.4568 12.9211 23.4568 11.079 22.2574 10.0795L15.4603 4.41523Z"
        fill="currentColor"
      />
    </svg>
  );
}

// An idle reel shows fruit `index`, so a spin starts from there and lands on `result`.
function Reel({
  index,
  result,
  isRevealed,
}: {
  index: number;
  result: number | null;
  isRevealed: boolean;
}) {
  return (
    <div
      // Only the reveal animates. Without the transition, the border snaps back to grey on reset.
      className={cn(
        'flex size-24 justify-center overflow-clip rounded-[28px] border-4',
        isRevealed && 'transition-colors duration-500',
      )}
      style={{
        borderColor: isRevealed && result !== null ? fruits[result].color : DEFAULT_BORDER_COLOR,
      }}
    >
      {result === null ? (
        <div className="space-y-2 pt-1">
          <div
            className={cn(TILE_CLASS, 'select-none')}
            style={{ backgroundColor: fruits[index].color, ...FRUIT_STYLE }}
          >
            {fruits[index].emoji}
          </div>
        </div>
      ) : (
        <motion.div
          className="space-y-2 pt-1 will-change-auto"
          initial={{ y: -index * TILE_PITCH }}
          animate={{ y: -(LANDING_CYCLE * fruits.length + result) * TILE_PITCH }}
          transition={{ ease: [0.77, 0, 0.175, 1], duration: 4, delay: index * 0.2 }}
        >
          {extendedFruits.map((fruit, idx) => (
            <div
              key={idx}
              className={TILE_CLASS}
              style={{ backgroundColor: fruit.color, ...FRUIT_STYLE }}
            >
              {fruit.emoji}
            </div>
          ))}
        </motion.div>
      )}
    </div>
  );
}

export function FruitSpin() {
  const [results, setResults] = useState<number[] | null>(null);
  const [revealedCount, setRevealedCount] = useState(0);
  const [isDragAtEnd, setIsDragAtEnd] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const x = useMotionValue(0);
  const isSpinning = results !== null;

  const maxOffset = () => trackRef.current!.offsetWidth - buttonRef.current!.offsetWidth;

  // The fill has the track's color, so it wipes out the label as the button passes over it.
  const fillWidth = useTransform(x, (latest) => {
    if (!trackRef.current || !buttonRef.current) return '0%';
    return `${Math.min(Math.max(latest / maxOffset(), 0), 1) * 100}%`;
  });

  const spin = () => {
    const next = Array.from({ length: 3 }, () => Math.floor(Math.random() * fruits.length));
    setResults(next);

    setTimeout(() => {
      next.forEach((_, idx) => setTimeout(() => setRevealedCount(idx + 1), idx * 300));

      setTimeout(() => {
        setResults(null);
        setRevealedCount(0);
      }, 3000);
    }, 4500);
  };

  const buttonStyle = isSpinning
    ? BUTTON_STYLES.spinning
    : isDragAtEnd
      ? BUTTON_STYLES.atEnd
      : BUTTON_STYLES.default;

  return (
    <div className="my-8 flex w-[320px] flex-col gap-24">
      <div className="flex justify-between">
        {[0, 1, 2].map((idx) => (
          <Reel
            key={idx}
            index={idx}
            result={results?.[idx] ?? null}
            isRevealed={idx < revealedCount}
          />
        ))}
      </div>
      <div className="rounded-full bg-[#f7f7f7] p-1">
        <div ref={trackRef} className="relative">
          {!isSpinning && (
            <TextShimmer
              duration={1.5}
              spread={3}
              className={cn(
                'absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-sm font-medium select-none',
                'dark:[--base-color:#b3b3b3] dark:[--base-gradient-color:#e0e0e0]',
              )}
            >
              Drag to Spin
            </TextShimmer>
          )}
          <motion.div
            className="absolute top-1/2 left-0 h-[32px] -translate-y-1/2 rounded-full bg-[#f7f7f7]"
            style={{ width: fillWidth }}
          />
          <motion.button
            ref={buttonRef}
            drag={isSpinning ? false : 'x'}
            dragDirectionLock
            dragConstraints={trackRef}
            dragElastic={0.05}
            dragMomentum={false}
            onDrag={(_, info) => setIsDragAtEnd(info.offset.x >= maxOffset() - 5)}
            onDragEnd={() => {
              if (isDragAtEnd) spin();
              setIsDragAtEnd(false);
              animate(x, 0, SPRING);
            }}
            style={{ x, ...buttonStyle }}
            className="flex h-[36px] w-[36px] items-center justify-center rounded-full shadow-xs hover:cursor-grab active:cursor-grabbing"
          >
            <ArrowPathRightFilled className="size-5" />
          </motion.button>
        </div>
      </div>
    </div>
  );
}
