import Image from 'next/image';
import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="flex flex-col items-center gap-16">
        <div className="translate-x-6">
          <Image src="/not-found.svg" alt="" width={134} height={127} loading="eager" />
        </div>
        <Link
          href="/"
          className="flex w-fit cursor-pointer items-center justify-center rounded-full bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition-[scale,background-color] duration-200 ease-out hover:scale-97 hover:bg-neutral-900/90 active:scale-97"
        >
          Go back
        </Link>
      </div>
    </div>
  );
}
