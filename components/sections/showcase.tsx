import { ComponentContainer } from '../ui/component-container';
import { snippets } from '@/components/snippets';

export default function Showcase() {
  return (
    <div className="relative mb-32 flex flex-col gap-24">
      {snippets.map((snippet) => (
        <ComponentContainer key={snippet.slug} snippet={snippet} />
      ))}
    </div>
  );
}
