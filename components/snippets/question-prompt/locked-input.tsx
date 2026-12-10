import { type ReactNode, type RefObject, useEffect, useLayoutEffect } from 'react';
import { motion, useIsPresent, type Variants } from 'motion/react';

const visible = { opacity: 1, scale: 1, filter: 'blur(0px)' };
const textFaded = { opacity: 0 };
const textCleared = { opacity: 0, scale: 0.98, filter: 'blur(2px)' };
// The same message cross-fades in place between states; clearing and refilling it enters and
// leaves like everything else.
const composerTextVariants: Variants = {
  visible,
  hidden: (clearing: boolean) => (clearing ? textCleared : textFaded),
};

export function ComposerText({ clearing, children }: { clearing: boolean; children: ReactNode }) {
  const isPresent = useIsPresent();
  return (
    <motion.div
      data-present={isPresent}
      aria-hidden={!isPresent}
      custom={clearing}
      variants={composerTextVariants}
      initial="hidden"
      animate="visible"
      exit="hidden"
      className="origin-left"
    >
      {children}
    </motion.div>
  );
}

function textOffset(layer: Element, selection: Selection) {
  const range = document.createRange();
  range.selectNodeContents(layer);
  range.setEnd(selection.focusNode!, selection.focusOffset);
  return range.toString().length;
}

// The caret can't sit inside a phrase button, so an offset there snaps to its nearer edge.
function caretPoint(layer: Element, offset: number): [Node, number] {
  const walker = document.createTreeWalker(layer, NodeFilter.SHOW_TEXT);
  let remaining = offset;
  while (walker.nextNode()) {
    const text = walker.currentNode as Text;
    if (remaining <= text.length) {
      const locked = text.parentElement?.closest('[contenteditable=false]');
      if (!locked) return [text, remaining];
      const after = remaining * 2 > text.length;
      const neighbor = after ? locked.nextSibling : locked.previousSibling;
      if (neighbor instanceof Text) return [neighbor, after ? 0 : neighbor.length];
      const index = [...locked.parentNode!.childNodes].indexOf(locked);
      return [locked.parentNode!, index + (after ? 1 : 0)];
    }
    remaining -= text.length;
  }
  return [layer, layer.childNodes.length];
}

export function LockedInput({
  ref,
  contentKey,
  onEnter,
  children,
}: {
  ref: RefObject<HTMLDivElement | null>;
  contentKey: string;
  onEnter: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    const input = ref.current!;
    const blockEdit = (event: InputEvent) => event.preventDefault();
    input.addEventListener('beforeinput', blockEdit);
    return () => input.removeEventListener('beforeinput', blockEdit);
  }, [ref]);

  // Removing the old layer once it has faded out would drop the caret to the start, so move it
  // into the new layer right away: at the same character, or at the end when the message refills.
  useLayoutEffect(() => {
    const input = ref.current!;
    const selection = getSelection();
    if (document.activeElement !== input || !selection?.focusNode) return;
    const layer = input.querySelector('[data-present=true]');
    if (!layer) {
      selection.collapse(input, 0);
      return;
    }
    const { focusNode } = selection;
    const from = (focusNode instanceof Element ? focusNode : focusNode.parentElement)?.closest(
      '[data-present]',
    );
    if (from === layer) return;
    const offset = from ? textOffset(from, selection) : Infinity;
    selection.collapse(...caretPoint(layer, offset));
  }, [ref, contentKey]);

  return (
    <div
      ref={ref}
      contentEditable
      suppressContentEditableWarning
      role="textbox"
      aria-label="Message"
      aria-readonly
      inputMode="none"
      spellCheck={false}
      onKeyDown={(event) => {
        if (event.key !== 'Enter' || event.target !== event.currentTarget) return;
        event.preventDefault();
        onEnter();
      }}
      // IME composition writes to the DOM before beforeinput can be cancelled, so end it by blurring.
      onCompositionStart={(event) => event.currentTarget.blur()}
      className="grid min-h-12 cursor-text caret-neutral-900 outline-none *:col-start-1 *:row-start-1"
    >
      {children}
    </div>
  );
}
