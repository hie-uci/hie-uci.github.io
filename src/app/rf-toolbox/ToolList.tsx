import Link from '@/components/Link';
import { toolPath, type Tool } from './tools';

/** Tools as rows of one panel: the name, then what it does. */
export default function ToolList({ tools }: { tools: Tool[] }) {
  return (
    <ul className="rounded-2xl glass-ios divide-y divide-panel-line">
      {tools.map((tool) => (
        <li key={tool.slug}>
          <Link href={toolPath(tool.slug)} className="group grid gap-x-6 gap-y-1 px-5 py-4 transition-colors hover:bg-uci-blue/5 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:items-baseline sm:px-6">
            <span className="text-[15px] font-semibold leading-snug text-ink underline decoration-ink/25 underline-offset-4 group-hover:text-accent-ink group-hover:decoration-current">
              {tool.name}
            </span>
            <span className="text-sm leading-relaxed text-ink-2">{tool.description}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
