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

const TILE_SIZE = 80;
const TILE_GAP = 8;
const TILE_PITCH = TILE_SIZE + TILE_GAP;

const TILE_CLASS = 'flex shrink-0 items-center justify-center rounded-[20px] text-3xl';

const FRUIT_STYLE = {
  width: TILE_SIZE,
  height: TILE_SIZE,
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

const TRACK_BACKGROUND = 'bg-[#f7f7f7]';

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

function Reel({
  position,
  idleFruit,
  result,
  isRevealed,
}: {
  position: number;
  idleFruit: number;
  result: number | null;
  isRevealed: boolean;
}) {
  return (
    <div
      className={cn(
        'flex size-24 justify-center overflow-clip rounded-[28px] border-4',
        isRevealed && 'transition-colors duration-500',
      )}
      style={{
        borderColor: isRevealed && result !== null ? fruits[result].color : DEFAULT_BORDER_COLOR,
      }}
    >
      {result === null ? (
        <div className="flex flex-col pt-1" style={{ gap: TILE_GAP }}>
          <div
            className={cn(TILE_CLASS, 'select-none')}
            style={{ backgroundColor: fruits[idleFruit].color, ...FRUIT_STYLE }}
          >
            {fruits[idleFruit].emoji}
          </div>
        </div>
      ) : (
        <motion.div
          className="flex flex-col pt-1 will-change-auto"
          style={{ gap: TILE_GAP }}
          initial={{ y: -idleFruit * TILE_PITCH }}
          animate={{ y: -(LANDING_CYCLE * fruits.length + result) * TILE_PITCH }}
          transition={{ ease: [0.77, 0, 0.175, 1], duration: 4, delay: position * 0.2 }}
        >
          {extendedFruits.map((fruit, idx) => (
            <div
              // react-doctor-disable-next-line react-doctor/no-array-index-as-key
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

  const labelMaskWidth = useTransform(x, (latest) => {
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
    <div className="my-8 flex w-80 flex-col gap-24">
      <div className="flex justify-between">
        {[0, 1, 2].map((idx) => (
          <Reel
            key={idx}
            position={idx}
            idleFruit={idx}
            result={results?.[idx] ?? null}
            isRevealed={idx < revealedCount}
          />
        ))}
      </div>
      <div className={cn('rounded-full p-1', TRACK_BACKGROUND)}>
        <div ref={trackRef} className="relative">
          {!isSpinning && (
            <TextShimmer
              duration={1.5}
              spread={3}
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-sm font-medium select-none [--base-color:#b3b3b3] [--base-gradient-color:#e0e0e0]"
            >
              Drag to Spin
            </TextShimmer>
          )}
          <motion.div
            className={cn(
              'absolute top-1/2 left-0 h-8 -translate-y-1/2 rounded-full',
              TRACK_BACKGROUND,
            )}
            style={{ width: labelMaskWidth }}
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
            className="flex size-9 items-center justify-center rounded-full shadow-xs hover:cursor-grab active:cursor-grabbing"
          >
            <ArrowPathRightFilled className="size-5" />
          </motion.button>
        </div>
      </div>
    </div>
  );
}
