Build a three-reel fruit spin toy in this project, inspired by Honk (https://honk.me/). You drag a handle across a track to spin. The reels scroll and land one after another, and each reel's border lights up in its fruit's color. The drag should feel physical, and the landing should feel like it slows down for real.

## Layout

- Three reels in a row, about 320px wide in total. Each reel is a 96px rounded square (28px corners) with a 4px light gray border. It shows one 80px fruit tile (20px corners) with a colored background and a fruit emoji.
- Five fruits, each with its own color: 🍒 green, 🍌 indigo, 🫐 amber, 🍇 yellow, 🥝 red.
- Below the reels is a light gray pill track. A 36px round handle with a right-arrow icon starts at its left end. A "Drag to Spin" label in the middle of the track has a shimmer moving across it.

## Behavior

- The handle drags horizontally only, inside the track. Use direction lock, a little elasticity (about 0.05) and no momentum.
- A fill with the track's color follows behind the handle, so the label is wiped away as the handle passes over it.
- When the handle is within about 5px of the right end, it turns solid blue with a white icon. Otherwise it is white with a blue icon.
- On release, the handle springs back to the start (bounce 0.2, about 0.45s). If it was released at the end, a spin starts.
- While spinning, the handle is gray and cannot be dragged, and the label is hidden.
- When idle, reel N shows fruit N, and a spin scrolls from that fruit. The reels never jump before they move.

## Motion

- A spin picks three random results. Each reel scrolls a long strip of repeated fruits, about 20 full cycles, and lands exactly on its result.
- Each reel takes 4s with a strong ease-in-out (cubic-bezier 0.77, 0, 0.175, 1). Each reel starts 0.2s after the one before it.
- After the reels land, their borders change to the color of the fruit they landed on, one at a time, 300ms apart, with a 500ms color transition.
- About 3s later everything resets to idle. The borders snap back to gray with no transition, so only the reveal animates.
- Keep the scrolling strip on the GPU: animate transforms only, and promote the tiles to their own layers.

## Adapt it

Build this with this project's own stack, components and design tokens. The original uses React, Tailwind CSS and Motion (`motion/react`, with drag, `useMotionValue`, `useTransform` and `animate`). Use the same libraries if the project already has them. Otherwise pick the closest equivalent. Do not paste the reference file in as-is.

## Reference

The original source is the ground truth for exact values (colors, timings, sizes):
https://raw.githubusercontent.com/Smintfy/snippet/main/components/snippets/fruit-spin/fruit-spin.tsx

It imports two small local helpers. Inline them or use the project's equivalents:
- `cn` (clsx and tailwind-merge): https://raw.githubusercontent.com/Smintfy/snippet/main/lib/utils.ts
- `TextShimmer` (the shimmering label): https://raw.githubusercontent.com/Smintfy/snippet/main/components/ui/text-shimmer.tsx

Live demo: https://snippet.smintfy.com/fruit-spin
