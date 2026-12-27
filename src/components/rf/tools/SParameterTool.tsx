'use client';

import { ShieldCheck } from 'lucide-react';
import SParameterViewer from '../../SParameterViewer';
import { Note } from '../ui';

export default function SParameterTool() {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <p className="flex items-center gap-2 text-xs font-semibold text-trace-2-ink">
          <ShieldCheck size={14} aria-hidden="true" />
          100% Client-Side (No Data Collected)
        </p>
        <p className="text-sm leading-relaxed text-ink-2">Upload supported Touchstone v1/v2 full-matrix S-parameter files (up to 12 ports) to plot and extract Y/Z parameters, group delay, Rollett stability metrics, and first-order equivalent models. Unsupported matrix formats and parameter types are rejected explicitly.</p>
        <Note>Privacy Note: This tool processes your .sNp files entirely within your web browser. We do not upload, collect, or store any of your measurement or simulation data on our servers.</Note>
      </div>
      <SParameterViewer />
    </div>
  );
}
