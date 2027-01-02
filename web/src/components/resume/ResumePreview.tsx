import type { ResumeContent } from '../../lib/resumeBuilder';

export default function ResumePreview({ content }: { content: ResumeContent }) {
  return (
    <article aria-label="Resume preview" className="mx-auto max-w-[640px] break-words rounded-sm border border-slate-200 bg-white px-5 py-7 font-sans text-[13px] leading-[1.5] text-slate-900 shadow-sm sm:px-10 sm:py-9">
      <header className="mb-5">
        <h3 className="text-2xl font-bold leading-tight tracking-tight text-slate-950 sm:text-3xl">{content.name}</h3>
        <p className="mt-1 text-xs leading-relaxed text-slate-700">{content.contact}</p>
        {content.links.length > 0 && (
          <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs">
            {content.links.map((link, index) => <a key={index} className="underline" href={link.url} target="_blank" rel="noreferrer">{link.label}</a>)}
          </p>
        )}
      </header>
      {content.sections.map((section) => (
        <section key={section.title} className="mt-4">
          <h4 className="mb-2 border-b border-slate-400 pb-1 text-[11px] font-bold uppercase tracking-[0.1em]">{section.title}</h4>
          {section.text && <p className="whitespace-pre-line">{section.text}</p>}
          {section.lines && <Points lines={section.lines} />}
          {section.entries?.map((entry, index) => (
            <div key={index} className="mb-3">
              <div className="flex flex-wrap justify-between gap-x-3">
                <p className="font-semibold">{entry.title}</p>
                {entry.dates && <p className="text-xs text-slate-700">{entry.dates}</p>}
              </div>
              {entry.context && <p className="text-xs text-slate-700">{entry.context}</p>}
              {entry.link && <a className="text-xs underline" href={entry.link.url} target="_blank" rel="noreferrer">{entry.link.label}</a>}
              <Points lines={entry.points} />
            </div>
          ))}
        </section>
      ))}
    </article>
  );
}

function Points({ lines }: { lines: string[] }) {
  if (!lines.length) return null;
  return <ul className="mt-1 list-disc space-y-0.5 pl-4">{lines.map((line, index) => <li key={index}>{line}</li>)}</ul>;
}
