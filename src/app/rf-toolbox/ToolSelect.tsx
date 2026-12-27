'use client';

import { useRouter } from 'next/navigation';
import { CATEGORIES, toolPath, toolsIn, type ToolSlug } from './tools';

/** The compact tool switcher for narrow screens. */
export default function ToolSelect({ current }: { current: ToolSlug }) {
  const router = useRouter();
  return (
    <div>
      <label htmlFor="tool-select" className="field-label">Tool</label>
      <select
        id="tool-select"
        value={current}
        onChange={(e) => router.push(e.target.value ? toolPath(e.target.value as ToolSlug) : '/rf-toolbox/')}
        className="rf-input"
      >
        <option value="">All tools (directory)</option>
        {CATEGORIES.map((category) => (
          <optgroup key={category.id} label={category.name}>
            {toolsIn(category.id).map((tool) => (
              <option key={tool.slug} value={tool.slug}>{tool.short}</option>
            ))}
          </optgroup>
        ))}
      </select>
    </div>
  );
}
