import { PromptMenu } from '@/components/ui/prompt-menu';
import { IconTooltip } from '@/components/ui/tooltip';
import type { Snippet } from '@/components/snippets';
import { SquareArrowOutUpRight } from 'lucide-react';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import Link from 'next/link';

export async function ComponentContainer({
  snippet: { slug, name, description, tags, Component },
}: {
  snippet: Snippet;
}) {
  const prompt = await readFile(
    path.join(process.cwd(), 'components/snippets/prompts', `${slug}.md`),
    'utf8',
  );

  return (
    <div className="flex flex-col text-sm">
      <div className="flex flex-col gap-2">
        <h2 className="font-medium">{name}</h2>
        <p className="text-tertiary">
          {description}{' '}
          <a
            className="hover:text-primary underline"
            target="_blank"
            href={`https://github.com/Smintfy/ui-snippet/blob/main/components/snippets/${slug}.tsx`}
          >
            View source
          </a>
        </p>
      </div>
      <div className="mt-6 flex flex-col items-center justify-center rounded-xl border">
        <div className="flex w-full items-center justify-between rounded-t-xl border-b bg-neutral-50 px-3 py-2">
          <p className="text-tertiary font-mono text-xs">{slug}.tsx</p>
          <div className="flex items-center gap-1">
            <IconTooltip label="Open in new tab">
              <Link
                href={`/${slug}`}
                target="_blank"
                aria-label="Open in new tab"
                className="text-tertiary hover:text-primary flex size-6 cursor-pointer items-center justify-center rounded transition-colors hover:bg-neutral-100"
              >
                <SquareArrowOutUpRight className="size-3.5" />
              </Link>
            </IconTooltip>
            <PromptMenu name={name} prompt={prompt} />
          </div>
        </div>
        <div className="relative flex w-full justify-center px-6 py-16 md:px-0">
          <Component />
        </div>
      </div>
      <div className="mt-4 flex gap-2">
        {tags.map((tag) => (
          <span
            key={tag}
            className="text-secondary flex h-[20px] items-center rounded-full border px-[6px] text-xs"
          >
            {tag}
          </span>
        ))}
      </div>
    </div>
  );
}
