'use client';

import { motion, MotionConfig, AnimatePresence, useIsPresent } from 'motion/react';
import useMeasure from '@/hooks/use-measure';
import { useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

const BackButton = ({ onClick }: { onClick: () => void }) => {
  // AnimatePresence keeps the button mounted while it animates out. Disable it so the fading button can't be clicked.
  const isPresent = useIsPresent();

  return (
    <button
      type="button"
      aria-label="Go to previous step"
      disabled={!isPresent}
      onClick={onClick}
      className="text-tertiary flex h-[40px] w-fit cursor-pointer items-center rounded-lg px-3 font-medium select-none hover:bg-neutral-100"
    >
      Back
    </button>
  );
};

const AnimatedLabel = ({ label }: { label: string }) => {
  const ref = useRef(null);
  const { width } = useMeasure({ ref });

  return (
    // Both labels share one centered grid cell, so they cross-fade in place. The invisible copy gives the width to animate to.
    <motion.span
      animate={{ width: width || 'auto' }}
      className="grid grid-cols-[100%] justify-items-center"
    >
      <span ref={ref} aria-hidden className="invisible col-start-1 row-start-1 w-max">
        {label}
      </span>
      <AnimatePresence initial={false}>
        <motion.span
          key={label}
          initial={{ scale: 0.95, filter: 'blur(2.5px)', opacity: 0 }}
          animate={{ scale: 1, filter: 'blur(0)', opacity: 1 }}
          exit={{ scale: 0.95, filter: 'blur(2.5px)', opacity: 0 }}
          className="col-start-1 row-start-1 w-max"
        >
          {label}
        </motion.span>
      </AnimatePresence>
    </motion.span>
  );
};

const steps = [
  { title: 'This is step one', bars: ['w-2/3', 'w-1/2', 'w-3/4', 'w-1/4'] },
  { title: 'This is step two', bars: ['w-2/3', 'w-1/2', 'w-3/5'] },
  { title: 'This is step three', bars: ['w-2/3', 'w-1/2', 'w-3/4', 'w-1/4', 'w-2/5'] },
];

const hidden = { filter: 'blur(2.5px)', opacity: 0 };
const shown = { x: 0, filter: 'blur(0)', opacity: 1 };

const contentVariants = {
  initial: (direction: number) => ({ ...hidden, x: `${100 * direction}%` }),
  animate: shown,
  exit: (direction: number) => ({ ...hidden, x: `${-100 * direction}%` }),
};

const backVariants = {
  initial: (direction: number) => ({ ...hidden, x: 5 * direction }),
  animate: shown,
  exit: (direction: number) => ({ ...hidden, x: -5 * direction }),
};

const Stepper = ({ step }: { step: number }) => {
  return (
    <div
      role="progressbar"
      aria-label="Onboarding"
      aria-valuemin={1}
      aria-valuemax={steps.length}
      aria-valuenow={step + 1}
      aria-valuetext={`Step ${step + 1} of ${steps.length}`}
      // 29px is the card's p-1, the white card's border, and its p-6, so the left edge lines up with the title.
      className="flex items-center gap-1 self-start pl-[29px]"
    >
      {steps.map((_, index) => (
        <span
          key={index}
          className={cn(
            'h-1.5 rounded-full transition-[width,background-color] duration-300',
            index === step ? 'w-4 bg-indigo-600' : 'w-1.5 bg-neutral-200',
          )}
        />
      ))}
    </div>
  );
};

export function MultiStep() {
  const [currentStep, setCurrentStep] = useState(0);
  const [clickDirection, setClickDirection] = useState(1);
  const ref = useRef(null);
  const { height } = useMeasure({ ref });

  const step = steps[currentStep];
  const isLastStep = currentStep === steps.length - 1;

  return (
    <div className="flex h-[400px] items-start">
      <MotionConfig transition={{ type: 'spring', bounce: 0, duration: 0.3 }}>
        <div className="flex w-full max-w-[460px] flex-col gap-3">
          <Stepper step={currentStep} />
          <div
            className={cn(
              'relative flex w-full max-w-[460px] flex-col overflow-hidden rounded-2xl bg-neutral-50 will-change-transform',
              'shadow-[0px_0px_0px_1px_rgba(0,0,0,0.10),0px_12px_24px_-6px_rgba(51,51,51,0.03),0px_8px_16px_-4px_rgba(51,51,51,0.03),0px_4px_8px_-2px_rgba(51,51,51,0.03),0px_2px_4px_-0.5px_rgba(51,51,51,0.03)]',
            )}
          >
            <div className="p-1">
              {/* Only this height animates. The footer and the outer card follow it in normal flow, so they move together. */}
              <motion.div
                animate={{ height: height || 'auto' }}
                className="border-primary/10 mb-4 box-content overflow-hidden rounded-xl border bg-white"
              >
                <div ref={ref} className="relative p-6">
                  <AnimatePresence mode="popLayout" initial={false} custom={clickDirection}>
                    <motion.div
                      key={currentStep}
                      variants={contentVariants}
                      initial="initial"
                      animate="animate"
                      exit="exit"
                      custom={clickDirection}
                      className="flex flex-col gap-6"
                    >
                      <div className="flex flex-col gap-2">
                        <h2 className="text-base font-medium">{step.title}</h2>
                        <p className="text-secondary">
                          This is a multi-step component. It{"'"}s a great way to guide users
                          through a process.
                        </p>
                      </div>
                      <div className="flex flex-col gap-2">
                        {step.bars.map((width) => (
                          <div key={width} className={cn('h-5 rounded-md bg-neutral-100', width)} />
                        ))}
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </motion.div>
              <div className="mb-3 flex px-2">
                <AnimatePresence initial={false} custom={clickDirection}>
                  {currentStep > 0 && (
                    <motion.div
                      key="back"
                      variants={backVariants}
                      initial="initial"
                      animate="animate"
                      exit="exit"
                      custom={clickDirection}
                    >
                      <BackButton
                        onClick={() => {
                          setCurrentStep((prev) => prev - 1);
                          setClickDirection(-1);
                        }}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
                <button
                  type="button"
                  aria-label="Go to next step"
                  className="ml-auto flex h-[40px] w-fit cursor-pointer items-center rounded-lg border border-indigo-600 bg-gradient-to-b from-indigo-500 to-indigo-600 px-3 font-medium text-white select-none hover:from-indigo-500/80 hover:to-indigo-600/80"
                  onClick={() => {
                    if (isLastStep) {
                      toast.message('Onboarding completed', {
                        description: 'Now you know what to do.',
                      });
                      setCurrentStep(0);
                      return;
                    }
                    setCurrentStep((prev) => prev + 1);
                    setClickDirection(1);
                  }}
                >
                  <AnimatedLabel label={isLastStep ? 'Complete' : 'Continue'} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </MotionConfig>
    </div>
  );
}
