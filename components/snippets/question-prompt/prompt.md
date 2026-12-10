Build an AI chat composer in this project that asks follow-up questions before it sends. The composer holds a vague, prefilled message. When the user presses Send, the text shimmers while it "processes", the ambiguous phrases get highlighted, and a small menu above the composer asks about each phrase in turn. Sending shows a toast, clears the composer, and then refills it to reset the demo.

## Layout

- The composer is a light gray (`#f4f4f4`) rounded box. The message text sits at the top. A bottom row holds a round white attachment button (a paperclip icon) on the left and a round cyan Send button with an arrow-up icon on the right.
- The prefilled message is "I’m looking for a rent in jakarta, 2 bedrooms." It is a mock: the message can take focus and a caret like an input, but it cannot be typed into or deleted. Its ambiguous phrases are "rent", "jakarta" and "2 bedrooms".
- The menu floats above the composer, with the same width. It is white with rounded corners and a layered box-shadow whose first layer is a 1px ring (no CSS border). It has a small gray question header, three option rows, and a last row that is a text input ("Enter your own answer…"). Every row, the input row too, starts with a 20px number badge (1–4): `#f4f4f4` with `neutral-500` digits. The focused or hovered row gets a `cyan-600` 5% background, its badge turns solid `cyan-800` with white digits, and its label turns `cyan-800`.
- Use one accent color (Tailwind `cyan-800`) for the Send button, for the bold highlight background (white text), and for the text on the soft highlight. The soft highlight background is `cyan-600` at 10% opacity. Highlights hug the words with a small radius and 1px of padding.
- Reserve a fixed height for the whole component, tall enough for the composer plus the tallest menu (370px here), and pin the composer to the bottom. Position the menu absolutely above the composer, so that nothing moves when the menu appears.

## Behavior

- The bottom-right button is one icon-only 32px circle that is always present and changes with the state: an arrow-up icon for Send, then a filled square for Stop while the AI works, then the arrow-up again for "Send now" while the menu is open. Give it an accessible label for each state ("Send", "Stop", "Send now").
- Both buttons have tooltips. Send and Send now show their label with an Enter key glyph in a `kbd`. The attachment button (labelled "Attach files") shows "Attach files". Stop has no tooltip. Put both tooltips in one provider with a 400ms delay, so that once one is open, the other opens instantly with no animation.
- The message is a focusable `contentEditable` `role="textbox"` with `aria-readonly`. A native `beforeinput` listener cancels every edit (React's `onBeforeInput` misses deletions). Use `inputMode="none"` so phones do not open a keyboard, turn off spellcheck, mark the phrase buttons `contentEditable={false}`, and blur on `compositionstart`, because IME composition can write before `beforeinput` is cancelled. Enter in the message presses the button when it shows the arrow (Send or Send now) and does nothing during Stop. Each state change swaps the message's layer, and removing the old layer would drop the caret to the start. So when the new layer mounts, move the caret into it at the same character offset. If that offset falls inside a phrase button, snap to the nearer edge. Set an explicit caret color, because the shimmer's text is transparent.
- Pressing Send turns the arrow into the stop square and renders the message with a text shimmer for about 1s. Then all three phrases get the soft highlight. About 0.7s later the menu opens for the first phrase, and that phrase switches to the bold highlight.
- "rent" asks "What kind of place are you looking for?" (Apartment, House, Kost (boarding room)). "jakarta" asks "Which area of Jakarta?" (Central, North, South, East and West Jakarta: all five cities). A click on an option, or Enter in the text input, answers the question and moves to the next unanswered phrase after it (never back to one the user skipped), or to the group when none is left.
- "2 bedrooms" opens a group menu, "Any other specifications?". Its rows are "Number of bathrooms" (1, 2, 3 or more), "Furnishing" (Fully furnished, Semi-furnished, Unfurnished) and "Near public transport" (MRT or KRL station, TransJakarta stop, Not needed). Each row opens its own sub-question menu with those three options and a text input. After an answer, the group menu comes back and shows the answer right-aligned and truncated. Its last row is an "Others…" input. Escape in a sub-question goes back to the group.
- Escape anywhere else in the composer closes the menu. The phrases stay softly highlighted, the answers are kept, and focus moves to the message. A phrase click reopens its menu, no timer reopens it, and Send now (or Enter in the message) still sends.
- While the menu is open, the arrow-up button acts as "Send now". It sends right away, however many questions are answered. Enter in "Others…" also sends.
- Each highlighted phrase is a button that reopens its menu, so answers can be changed.
- An answered phrase shows that it's done: it drops its soft background and keeps the `cyan-800` text. While its menu is open, it still takes the bold highlight.
  - A single-choice phrase is replaced by its answer: "rent" becomes "house", and "jakarta" becomes "Central Jakarta". "rent" is a common noun, so its answer reads in lowercase and its article follows it ("a house", "an apartment"). Keep the article outside the phrase button.
  - "2 bedrooms" keeps its words and shows how many of its questions are answered as a citation-style superscript right after the phrase, outside the highlight: `+2` (11px, `cyan-800`, raised 0.5em, zero line height so the line doesn't grow). Text in "Others…" counts too, so the count goes up to +4. Give the button an `aria-label` such as "2 bedrooms, 2 answered".
- Sending shows a toast titled "Message sent" with a playful description ("Too bad there’s no AI on the other end."). The message clears at the same time and stays empty for about 1s, while Send stays disabled (50% opacity). Then the prefilled message comes back with the caret at its end. If focus was anywhere in the composer (the menu or the button), move it to the message, so that closing the menu doesn't drop focus to the page.
- Stop interrupts the processing and returns to the prefilled message.
- Keyboard: when a menu opens or its content changes, focus the row of the current answer (or the first row). Arrow keys move between rows and the input. A digit key picks that row: it first moves focus to the row so the choice shows, then about 200ms later 1–3 answer (or open a group field). 4 focuses the input without typing the digit. Drop a pending pick if the menu changes first. Digits typed inside an input stay text. Give each row `aria-keyshortcuts`. Left and right arrows go to the previous or next question without answering, and stop at the first and last. Inside a sub-question, left goes back to the group, like Escape. In an input, left and right keep moving the caret. Hovering a row focuses it, so the mouse and the keyboard share one highlight. Do not take focus when the first menu opens on its timer if the user has moved focus somewhere else. Each menu is a `role="group"` labelled by its header, and a polite live region announces "Processing".

## Motion

Use one spring for everything unless noted: no bounce, about 0.3s. Nothing translates. Every element enters by scaling up from slightly smaller to full size while it fades in and unblurs, and leaves by scaling back down while it fades out and blurs.

- The message cross-fades in place (opacity only) between its own states, so the text never moves. Clearing it after a send and refilling it use the shared exit and enter instead: 0.98 scale from the left edge, with a 2px blur. Pick the variant through `AnimatePresence`'s `custom`, because a leaving element no longer gets new props.
- The button never remounts. When its icon changes, the old and new icon cross-fade in place, scaling between 0.6 and 1 with a 2.5px blur, on a faster spring (no bounce, about 0.2s). Send and Send now share the arrow, so switching between them does not animate.
- Both composer buttons press down to 0.95 scale (about 150ms, with a strong ease-out: `cubic-bezier(0.23, 1, 0.32, 1)`). Scale an inner face, not the button itself, so the hitbox keeps its full 32px while pressed. On hover, the Send button gets a 5% black overlay, and the ghost attachment button only darkens its icon to the foreground color.
- The menu scales from 0.9 with a 2px blur, on a quicker spring: about 0.25s to open and 0.15s to close, so Escape feels instant. Its transform origin is the bottom edge, under the center of the phrase it asks about, so it grows out of that phrase and shrinks back into it.
- Tooltips fade in and scale from 0.97 over 125ms with the same strong ease-out, from their trigger.
- When the menu switches to another question, the new content replaces the old instantly, with no transition, and the height changes with it. Menus can have any number of rows.
- The highlight colors change instantly, with no transition. The shimmer, the plain text and the highlighted text use the same font metrics, so the text does not reflow between states.

## Adapt it

Build this with this project's own stack, components and design tokens. The original uses React, Tailwind CSS, Motion (`motion/react`, with `AnimatePresence` and `MotionConfig`), Base UI (`@base-ui/react/tooltip`) for the tooltips, Lucide icons (`Paperclip`, `ArrowUp`, `Square`, `CornerDownLeft`) and Sonner for the toast. It models the flow as a reducer state machine (idle, processing, highlighted, asking, reviewing, sent) over one table of phrases and their questions. Use the same libraries if the project already has them. Otherwise pick the closest equivalent. Do not paste the reference files in as-is.

## Reference

The original source is the ground truth for exact values (spring, sizes, colors, shadows). Read all five files:
- `question-prompt.tsx` (the composer and its buttons): https://raw.githubusercontent.com/Smintfy/snippet/main/components/snippets/question-prompt/question-prompt.tsx
- `questions.ts` (the phrases, their questions and options): https://raw.githubusercontent.com/Smintfy/snippet/main/components/snippets/question-prompt/questions.ts
- `machine.ts` (the reducer state machine): https://raw.githubusercontent.com/Smintfy/snippet/main/components/snippets/question-prompt/machine.ts
- `question-menu.tsx` (the question menu and its keyboard handling): https://raw.githubusercontent.com/Smintfy/snippet/main/components/snippets/question-prompt/question-menu.tsx
- `locked-input.tsx` (the read-only message and its caret): https://raw.githubusercontent.com/Smintfy/snippet/main/components/snippets/question-prompt/locked-input.tsx

Together they import two small local helpers. Inline them or use the project's equivalents:
- `cn` (clsx and tailwind-merge): https://raw.githubusercontent.com/Smintfy/snippet/main/lib/utils.ts
- `TextShimmer` (a gradient sweep across clipped text): https://raw.githubusercontent.com/Smintfy/snippet/main/components/ui/text-shimmer.tsx

Live demo: https://snippet.smintfy.com/question-prompt
