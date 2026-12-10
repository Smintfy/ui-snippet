Build a multi-step onboarding card in this project. Three steps, a Back and a Continue button, and a stepper above the card. Each step change should feel like one continuous motion: the content slides, the card resizes to fit, and the buttons update, all together.

## Layout

- A row of small pill dots above the card shows progress. The active dot is wider (6px to 16px) and uses the accent color. The rest are light gray. Width and color transition over about 300ms.
- The card is a light gray shell with 4px padding around an inner white panel that has a thin border. The step content lives in the white panel. A footer row under it holds Back on the left and Continue on the right.
- Each step has a title, one line of body text, and a few gray placeholder bars. Give the steps different numbers of bars so their heights differ.
- Reserve a fixed height for the whole component so the page below does not move when the card grows or shrinks.

## Behavior

- Continue goes forward. Back goes back. Back only exists after the first step.
- On the last step the button label reads "Complete". Pressing it shows a toast ("Onboarding completed") and returns to step one.
- The stepper is a `progressbar` with `aria-valuenow`, `aria-valuemax` and `aria-valuetext` ("Step 2 of 3").

## Motion

Use one spring for everything: no bounce, about 0.3s.

- The content slides horizontally by its full width in the direction of travel. Going forward, the old step leaves to the left and the new one enters from the right. Going back reverses it. Both blur (about 2.5px) and fade while they move, and they overlap during the transition instead of waiting for each other.
- Only the white panel's height animates, to the measured height of the new step. The footer and the outer shell follow in normal flow, so nothing else needs its own animation.
- Back enters and leaves with a small 5px slide in the direction of travel, plus the same blur and fade. Disable it while it animates out so a fading button cannot be clicked.
- "Continue" and "Complete" cross-fade in place with a slight scale (0.95) and blur. The button's width animates to the new label's width. One way to do this is to stack both labels in one grid cell and measure an invisible copy of the current label.

## Adapt it

Build this with this project's own stack, components and design tokens. The original uses React, Tailwind CSS, Motion (`motion/react`, with `AnimatePresence` and `MotionConfig`) and Sonner for the toast. Use the same libraries if the project already has them. Otherwise pick the closest equivalent. Do not paste the reference file in as-is.

## Reference

The original source is the ground truth for exact values (spring, sizes, colors, shadows):
https://raw.githubusercontent.com/Smintfy/snippet/main/components/snippets/multi-step/multi-step.tsx

It imports two small local helpers. Inline them or use the project's equivalents:
- `cn` (clsx and tailwind-merge): https://raw.githubusercontent.com/Smintfy/snippet/main/lib/utils.ts
- `useMeasure` (a ResizeObserver hook): https://raw.githubusercontent.com/Smintfy/snippet/main/hooks/use-measure.tsx

Live demo: https://snippet.smintfy.com/multi-step
