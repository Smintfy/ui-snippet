Build a six-digit verification code input in this project, in the style of the OTP screen from Family (https://x.com/benjitaylor/status/1900685689400029562). Every state change should be visible and quick: digits roll in, the focus ring glides between slots, wrong input shakes, and verifying pulses across the slots.

## Layout

- A heading ("Verification Code") and one line of supporting text.
- Six slots in two groups of three, with a short rounded dash between the groups. Each slot is about 36×40px, light gray, with 10px corners. An empty slot shows a faint "0" placeholder.
- Under the slots: "Didn't receive a code? Resend", then a fixed-height area for an error message, then a full-width pill Submit button.
- Reserve the error area's height so the button does not jump when the error appears.

## Behavior

- Only digits are accepted. Any other character is rejected and shakes the row.
- Submit is disabled and faded until all six digits are entered. Enter submits when the code is complete.
- Submitting starts a simulated two-second check. Ignore further submits while it runs.
- The correct code is 123456. A correct code shows a success toast. A wrong code shakes the row and shows an "Invalid validation code" error. Either way, the input clears and focus returns to the first slot.
- Typing again clears the error.
- Resend shows a toast that a new code was sent.

## Motion

- A typed digit rises into its slot from about 15px below while fading from 25% to full opacity, in about 80ms.
- The active slot has a 3px blue ring. The ring is one shared element that glides to the next slot (shared layout, about 120ms ease-in-out) instead of jumping.
- A shake is a horizontal keyframe wobble (0, -5, 5, -2.5, 2.5, 0 px) over 0.3s. The ring turns red while it shakes.
- While verifying, the slots pulse (opacity 1 to 0.4) with a 100ms stagger from left to right, and the ring hides. The button turns gray, and its label swaps to a spinner and "Verifying", which slides in from above.
- The error pill pops in from the left, from scale 0.2 and about -80px to its place, in about 100ms, and leaves the same way.
- The Submit button scales to 0.97 on hover and press, but not while disabled.

## Adapt it

Build this with this project's own stack, components and design tokens. The original uses React, Tailwind CSS, Motion (`motion/react`, with `AnimatePresence` and `layoutId`), `input-otp` by guilhermerodz (https://input-otp.rodz.dev) for the input itself, and Sonner for toasts. Use the same libraries if the project already has them. Otherwise pick the closest equivalent. Keep a real input underneath, so paste, autofill and the keyboard work. Do not paste the reference file in as-is.

## Reference

The original source is the ground truth for exact values (timings, colors, sizes):
https://raw.githubusercontent.com/Smintfy/snippet/main/components/snippets/family-style-otp/family-style-otp.tsx

It imports one small local helper. Inline it or use the project's equivalent:
- `cn` (clsx and tailwind-merge): https://raw.githubusercontent.com/Smintfy/snippet/main/lib/utils.ts

It also uses a `fast-pulse` CSS keyframe animation (opacity 1 to 0.4 to 1, over 0.6s, repeating), defined in https://raw.githubusercontent.com/Smintfy/snippet/main/app/globals.css

Live demo: https://snippet.smintfy.com/family-style-otp
