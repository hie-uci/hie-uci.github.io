import Link from '@/components/Link';
import { CATEGORIES, toolPath, toolsIn, type Tool } from './tools';

const itemClass = 'block border-l-2 py-1.5 pl-3 text-sm leading-snug';

/** The desktop tool list: categories that fold, with the current one open. */
export default function ToolNav({ current }: { current: Tool }) {
  return (
    <nav aria-label="RF Toolbox tools" className="rounded-2xl glass-ios p-3">
      <Link href="/rf-toolbox/" className="block rounded-md px-2 py-2 text-sm font-semibold text-accent-ink hover:underline">
        All tools
      </Link>
      {CATEGORIES.map((category) => (
        <details key={category.id} open={category.id === current.category} className="group border-t border-panel-line">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 rounded-md px-2 py-2.5 text-[13px] font-semibold text-ink hover:text-accent-ink [&::-webkit-details-marker]:hidden">
            {category.name}
            <span aria-hidden="true" className="text-ink-3 transition-transform group-open:rotate-90">›</span>
          </summary>
          <ul className="pb-2 pl-1">
            {toolsIn(category.id).map((tool) => (
              <li key={tool.slug}>
                {tool.slug === current.slug ? (
                  <span aria-current="page" className={`${itemClass} border-trace font-semibold text-accent-ink`}>{tool.short}</span>
                ) : (
                  <Link href={toolPath(tool.slug)} className={`${itemClass} border-line text-ink-2 hover:border-line-strong hover:text-accent-ink`}>{tool.short}</Link>
                )}
              </li>
            ))}
          </ul>
        </details>
      ))}
    </nav>
  );
}
