import StickyHeader from './sticky-header';

export default function Header() {
  return (
    <>
      <StickyHeader />
      <p className="text-tertiary mt-3 mb-24 text-sm">
        A playground for interaction and motion experiments, by smintfy. Check out the{' '}
        <a
          href="https://github.com/Smintfy/snippet"
          target="_blank"
          className="hover:text-primary underline"
        >
          GitHub repository
        </a>
        .
      </p>
    </>
  );
}
