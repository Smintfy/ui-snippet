'use client';

import { motion, MotionConfig } from 'motion/react';
import { Dialog } from '@base-ui/react/dialog';
import { useId, useState } from 'react';
import { X } from 'lucide-react';
import Image from 'next/image';

const MotionImage = motion.create(Image);

export function ImagePreview() {
  const [isOpen, setIsOpen] = useState(false);
  // Motion links every element that shares a layoutId, so each instance needs its own.
  const id = useId();

  return (
    <div className="relative flex w-[260px] flex-col rounded-xl border">
      <MotionConfig transition={{ type: 'spring', stiffness: 300, damping: 30 }}>
        <Dialog.Root open={isOpen} onOpenChange={setIsOpen}>
          <Dialog.Trigger
            nativeButton={false}
            tabIndex={-1}
            render={
              <motion.div
                layoutId={`image-preview-dialog${id}`}
                className="relative z-10 aspect-video w-full cursor-pointer rounded-lg"
              />
            }
          >
            <MotionImage
              layoutId={`image-preview${id}`}
              src="/gyoza-shop.jpg"
              alt="gyoza shop in Tokyo, Japan."
              fill
              preload
              sizes="100%"
              className="rounded-lg object-cover"
            />
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Backdrop className="fixed inset-0 z-40 h-full w-full bg-backdrop backdrop-blur-xs" />
            <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
              <Dialog.Popup className="w-[720px]" finalFocus={false}>
                <Dialog.Title className="sr-only">Image Preview</Dialog.Title>
                <Dialog.Description className="sr-only">
                  Interaction built using shared layout animations and Base UI dialog primitive.
                </Dialog.Description>
                {/* Base UI keeps the popup a frame after closing. Removing the panel with the state change lets Motion animate both images back to the thumbnail. */}
                {isOpen && (
                  <motion.div
                    layoutId={`image-preview-dialog${id}`}
                    className="relative aspect-video w-full overflow-hidden rounded-2xl"
                  >
                    <MotionImage
                      layoutId={`image-preview${id}`}
                      src="/gyoza-shop.jpg"
                      alt="gyoza shop in Tokyo, Japan."
                      fill
                      sizes="100%"
                      className="rounded-2xl object-cover select-none"
                    />
                    <Dialog.Close
                      aria-label="Close dialog"
                      className="absolute top-3 right-3 z-10 h-fit w-fit rounded-full border border-white/20 bg-white/20 p-[6px] backdrop-blur hover:bg-white/50 focus-visible:outline-none"
                    >
                      <X size={20} color="white" />
                    </Dialog.Close>
                  </motion.div>
                )}
              </Dialog.Popup>
            </div>
          </Dialog.Portal>
        </Dialog.Root>
      </MotionConfig>
    </div>
  );
}
