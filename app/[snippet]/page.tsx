import { snippets } from '@/components/snippets';
import { notFound } from 'next/navigation';

export function generateStaticParams() {
  return snippets.map(({ slug }) => ({ snippet: slug }));
}

export default async function SnippetPage({ params }: PageProps<'/[snippet]'>) {
  const { snippet } = await params;
  const match = snippets.find(({ slug }) => slug === snippet);
  if (!match) notFound();

  return (
    <div className="mx-auto flex min-h-screen max-w-lg items-center px-4 text-sm md:px-0">
      <div className="mx-auto flex w-full flex-col items-center">
        <match.Component />
      </div>
    </div>
  );
}
