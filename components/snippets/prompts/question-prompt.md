Build an AI chat composer in this project that asks follow-up questions before it sends. The composer holds a vague, prefilled message. When the user presses Send, the text shimmers while it "processes", the ambiguous phrases get highlighted, and a small menu above the composer asks about each phrase in turn. The answers become a specific message that is sent as a chat bubble.

## Layout

- The composer is a light gray (`#f4f4f4`) rounded box. The message text sits at the top. A bottom row holds a round white attachment button (a paperclip icon) on the left and a pill-shaped Send button on the right.
- The prefilled message is "I’m looking for a rent in jakarta, 2 bedrooms." It is a mock, so it is plain text, not an input. Its ambiguous phrases are "rent", "jakarta" and "2 bedrooms".
- The menu floats above the composer, with the same width. It is white with rounded corners and a layered box-shadow whose first layer is a 1px ring (no CSS border). It has a small gray question header, three option rows, and a last row that is a text input ("Enter your own answer…"). The focused or hovered row gets the `#f4f4f4` background.
- Use one accent color (Tailwind `cyan-800`) for the Send button, for the bold highlight background (white text), and for the text on the soft highlight. The soft highlight background is `cyan-600` at 10% opacity. Highlights hug the words with a small radius and 1px of padding.
- After sending, a gray bubble with a small "You" label above it shows the composed message. The composer then shows the placeholder "Ask anything…", and a round replay button replaces Send.
- Reserve a fixed height for the whole component and pin the composer to the bottom. Position the menu absolutely above the composer, so that nothing moves when the menu or the message appears.

## Behavior

- The bottom-right button is always present and changes with the state: Send, then a round icon-only Stop button (a filled square) while the AI works, then "Send now" while the menu is open, then Replay.
- Pressing Send turns the button into Stop and renders the message with a text shimmer for about 1s. Then all three phrases get the soft highlight. About 0.7s later the menu opens for the first phrase, and that phrase switches to the bold highlight.
- "rent" asks "What kind of rent are you looking for?" (Apartment, House, Shared / Kost). "jakarta" asks "Which area of Jakarta?" (South, East, West Jakarta). A click on an option, or Enter in the text input, answers the question and moves to the next unanswered phrase.
- "2 bedrooms" opens a group menu, "Any other specifications?". Its rows are "Number of bathrooms", "Kitchen specifications" and "Close to public transportation?". Each row opens its own sub-question menu with three options and a text input. After an answer, the group menu comes back and shows the answer right-aligned and truncated. Its last row is an "Others…" input. Escape in a sub-question goes back to the group.
- While the menu is open, the button in the composer reads "Send now". It sends the message right away, as it stands: answered phrases use their answers, and unanswered ones keep the original words. With no answers at all, the original message is sent unchanged. Enter in "Others…" also sends.
- Each highlighted phrase is a button that reopens its menu, so answers can be changed.
- The sent message is one sentence plus a bulleted list, for example "I’m looking for an apartment in South Jakarta." followed by "Specifications:" with "2 bedrooms", "1 bathroom", "microwave and electric stove" and "close to public transportation". Build it from the answers in one function.
- Stop interrupts the processing and returns to the prefilled message. So does Replay.
- Keyboard: when a menu opens or its content changes, focus the row of the current answer (or the first row). Arrow keys move between rows and the input. Hovering a row focuses it, so the mouse and the keyboard share one highlight. Do not take focus when the first menu opens on its timer if the user has moved focus somewhere else. Each menu is a `role="group"` labelled by its header, and a polite live region announces "Processing" and "Message sent".

## Motion

Use one spring for everything: no bounce, about 0.3s.

- When the button changes, the old and new buttons cross-fade in place, with a slight scale (0.9) and a 2px blur.
- The menu enters from slightly below (6px), at 0.98 scale and with a 2px blur. Its transform origin is the bottom. It leaves the same way.
- When the menu switches to another question, cross-fade the old and new content with a 2px blur. Keep every menu at three rows plus the input, so the menu height never changes.
- The highlight colors transition. The shimmer, the plain text and the highlighted text use the same font metrics, so the text does not reflow between states.
- The sent bubble enters from 8px below with a fade and a blur, and leaves the same way on replay.

## Adapt it

Build this with this project's own stack, components and design tokens. The original uses React, Tailwind CSS, Motion (`motion/react`, with `AnimatePresence` and `MotionConfig`) and Lucide icons (`Paperclip`, `RotateCcw`). It models the flow as a reducer state machine (idle, processing, highlighted, asking, sent) over one table of phrases and their questions. Use the same libraries if the project already has them. Otherwise pick the closest equivalent. Do not paste the reference file in as-is.

## Reference

The original source is the ground truth for exact values (spring, sizes, colors, shadows):
https://raw.githubusercontent.com/Smintfy/snippet/main/components/snippets/question-prompt.tsx

It imports two small local helpers. Inline them or use the project's equivalents:
- `cn` (clsx and tailwind-merge): https://raw.githubusercontent.com/Smintfy/snippet/main/lib/utils.ts
- `TextShimmer` (a gradient sweep across clipped text): https://raw.githubusercontent.com/Smintfy/snippet/main/components/ui/text-shimmer.tsx

Live demo: https://snippet.smintfy.com/question-prompt
