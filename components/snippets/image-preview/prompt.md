Build an image preview in this project. A small thumbnail card opens a large preview in a dialog, and the image itself grows from the thumbnail into the dialog. On close it shrinks back into the same spot. There should be no cross-fade and no separate "dialog appears" animation. It should look like one image moving.

## Layout

- The thumbnail is a 16:9 image, about 260px wide, with rounded corners, inside a bordered card.
- The open preview is centered, up to 720px wide, 16:9, with larger rounded corners. Behind it, a backdrop blurs the page.
- A round close button sits in the preview's top-right corner. It is a translucent white glass circle (white at about 20% with a backdrop blur) with a white X icon, and it brightens on hover.

## Behavior

- Clicking the thumbnail opens the dialog. The close button, Escape and a click on the backdrop close it.
- The dialog has a screen-reader-only title and description, and the close button has an accessible label.

## Motion

- Use a shared layout animation. The thumbnail wrapper and the preview panel share one layout ID, and the two images share another. The container and the image then morph together, position, size and corner radius included.
- Use a spring with stiffness 300 and damping 30.
- Generate the layout IDs per instance (for example with `useId`), so two previews on one page do not animate into each other.
- Watch out for dialog libraries that keep the popup mounted for a frame after closing. If the preview panel is still mounted, the layout animation has nothing to return to. Render the panel only while the open state is true, so the image animates back to the thumbnail.

## Adapt it

Build this with this project's own stack, components and design tokens. The original uses React, Tailwind CSS, Motion (`motion/react`, with `layoutId`), the Base UI Dialog (`@base-ui/react/dialog`), `next/image` and a Lucide X icon. Use the same libraries if the project already has them. Otherwise pick the closest equivalent, such as the project's existing dialog. Use any image the project already has, or a placeholder. Do not paste the reference file in as-is.

## Reference

The original source is the ground truth for exact values:
https://raw.githubusercontent.com/Smintfy/snippet/main/components/snippets/image-preview/image-preview.tsx

Live demo: https://snippet.smintfy.com/image-preview
