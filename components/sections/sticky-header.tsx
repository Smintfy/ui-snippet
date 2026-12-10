'use client';

import { useStickyState } from '@/hooks/use-sticky';
import { cn } from '@/lib/utils';
import { useRef } from 'react';

export default function StickyHeader() {
  const stickyRef = useRef<HTMLDivElement>(null!);
  const sticky = useStickyState(stickyRef);
  const isMeasured = sticky !== null;
  const isSticky = sticky?.isSticky ?? false;

  return (
    <>
      <div
        className={cn(
          'h-header z-header pointer-events-none inset-x-0 w-full',
          isMeasured ? 'fixed' : 'absolute',
        )}
      >
        <div
          className={cn(
            'absolute inset-0 border-b bg-white/80 backdrop-blur-lg',
            sticky?.animate && 'transition-opacity duration-100 ease-in-out',
            isSticky ? 'opacity-100' : 'opacity-0',
          )}
        />
      </div>
      <div
        className={cn(
          'z-header mt-header-offset pt-header-inset pointer-events-none',
          isMeasured ? 'sticky top-0' : 'relative',
        )}
        data-stuck={isSticky || undefined}
        ref={stickyRef}
      >
        <span className="pointer-events-auto flex h-5 w-fit items-center gap-2">
          <h1 className="header-logo text-sm font-medium">
            <button
              type="button"
              className="flex cursor-pointer items-center gap-1.5 rounded-sm outline-offset-2 transition-opacity duration-200 ease-out focus-visible:opacity-60"
              onClick={(e) => {
                const scroller = e.currentTarget.closest('[data-scroller]');
                const isScroller = scroller && getComputedStyle(scroller).overflowY !== 'visible';
                (isScroller ? scroller : document.scrollingElement)?.scrollTo({
                  top: 0,
                  behavior: 'smooth',
                });
              }}
            >
              <svg
                className="fill-neutral-300 transition-transform duration-200 ease-out hover:scale-110 hover:rotate-10"
                width="16"
                height="16"
                viewBox="0 0 18 18"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path d="M0.749159 4.42302C0.66252 2.76985 1.93359 1.35939 3.58817 1.27268L13.5745 0.74932C15.2291 0.662607 16.6406 1.93247 16.7272 3.58564L16.9894 8.58817L10.9976 8.90218C9.89457 8.95999 9.04719 9.9003 9.10495 11.0024L9.41798 16.9754L4.42483 17.2371C2.77025 17.3238 1.35871 16.054 1.27207 14.4008L0.749159 4.42302Z" />
                <path d="M10.4173 16.9367L10.1297 11.449C10.0864 10.6224 10.7219 9.91715 11.5492 9.87379L17.0417 9.58595L10.4173 16.9367Z" />
              </svg>
              Snippet
            </button>
          </h1>
        </span>
      </div>
    </>
  );
}
