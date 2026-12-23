import { useRef, useState } from 'react';
import { CheckCircle2, FileUp, Loader2, Save, X } from 'lucide-react';
import { extractTextFromFile, parseResumeText } from '../lib/resumeParser';
import type { UserProfile } from '../types';

interface Props {
  profile: UserProfile;
  onSave: (profile: UserProfile) => Promise<void>;
}

export default function ProfileTab({ profile, onSave }: Props) {
  const [draft, setDraft] = useState<UserProfile>(profile);
  const [skillInput, setSkillInput] = useState('');
  const [parsing, setParsing] = useState(false);
  const [notice, setNotice] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setParsing(true);
    setNotice('');
    try {
      const text = await extractTextFromFile(file);
      const parsed = parseResumeText(text, draft, file.name);
      setDraft(parsed);
      await onSave(parsed);
      setNotice(`Parsed "${file.name}" (${parsed.skills.length} skills found).`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Could not parse file.');
    } finally {
      setParsing(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  function update<K extends keyof UserProfile>(key: K, value: UserProfile[K]) {
    setDraft((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'fullName' && typeof value === 'string') {
        const parts = value.trim().split(/\s+/);
        next.firstName = parts[0] || '';
        next.lastName = parts.slice(1).join(' ');
      }
      return next;
    });
  }

  function addSkill() {
    const clean = skillInput.trim();
    if (!clean) return;
    if (!draft.skills.includes(clean)) {
      update('skills', [...draft.skills, clean]);
    }
    setSkillInput('');
  }

  function removeSkill(skill: string) {
    update('skills', draft.skills.filter((s) => s !== skill));
  }

  async function handleSave() {
    await onSave(draft);
    setNotice('Profile saved locally.');
    setTimeout(() => setNotice(''), 2200);
  }

  return (
    <div className="space-y-3">
      <div className="apple-card">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-[13px] font-semibold text-[#1d1d1f]">Resume Upload</h2>
            <p className="text-[11px] text-[#6e6e73]">
              {draft.resumeFileName ? `Loaded: ${draft.resumeFileName}` : 'PDF or TXT — parsed locally in browser'}
            </p>
          </div>
          <input ref={fileRef} type="file" accept=".pdf,.txt,.md" onChange={handleFile} className="hidden" />
          <button onClick={() => fileRef.current?.click()} disabled={parsing} className="apple-btn-primary px-3 py-1.5 text-[11.5px]">
            {parsing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileUp className="h-3.5 w-3.5" />}
            Upload
          </button>
        </div>
        {notice && (
          <p className="mt-2 flex items-center gap-1.5 rounded-xl bg-[#f5f5f7] px-2.5 py-1.5 text-[11px] text-[#1d1d1f]">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#0071e3]" />
            {notice}
          </p>
        )}
      </div>

      <div className="apple-card space-y-2.5">
        <h3 className="text-[12px] font-semibold text-[#1d1d1f]">Personal &amp; Links</h3>
        <div className="grid grid-cols-2 gap-2">
          <input className="apple-input col-span-2" placeholder="Full Name" value={draft.fullName} onChange={(e) => update('fullName', e.target.value)} />
          <input className="apple-input" placeholder="Email" value={draft.email} onChange={(e) => update('email', e.target.value)} />
          <input className="apple-input" placeholder="Phone (+91...)" value={draft.phone} onChange={(e) => update('phone', e.target.value)} />
          <input className="apple-input" placeholder="City" value={draft.city} onChange={(e) => update('city', e.target.value)} />
          <input className="apple-input" placeholder="Country" value={draft.country} onChange={(e) => update('country', e.target.value)} />
          <input className="apple-input col-span-2" placeholder="LinkedIn URL" value={draft.linkedin} onChange={(e) => update('linkedin', e.target.value)} />
          <input className="apple-input" placeholder="GitHub URL" value={draft.github} onChange={(e) => update('github', e.target.value)} />
          <input className="apple-input" placeholder="Portfolio URL" value={draft.portfolio} onChange={(e) => update('portfolio', e.target.value)} />
        </div>
      </div>

      <div className="apple-card space-y-2.5">
        <h3 className="text-[12px] font-semibold text-[#1d1d1f]">Education</h3>
        <div className="grid grid-cols-2 gap-2">
          <input className="apple-input col-span-2" placeholder="College / University" value={draft.college} onChange={(e) => update('college', e.target.value)} />
          <input className="apple-input" placeholder="Degree (B.Tech)" value={draft.degree} onChange={(e) => update('degree', e.target.value)} />
          <input className="apple-input" placeholder="Branch (CSE)" value={draft.branch} onChange={(e) => update('branch', e.target.value)} />
          <input className="apple-input" placeholder="Grad Year (2027)" value={draft.graduationYear} onChange={(e) => update('graduationYear', e.target.value)} />
          <input className="apple-input" placeholder="CGPA (8.5)" value={draft.cgpa} onChange={(e) => update('cgpa', e.target.value)} />
        </div>
      </div>

      <div className="apple-card space-y-2">
        <h3 className="text-[12px] font-semibold text-[#1d1d1f]">Skills</h3>
        <div className="flex gap-1.5">
          <input
            className="apple-input flex-1"
            placeholder="Add skill (e.g., React, Docker)"
            value={skillInput}
            onChange={(e) => setSkillInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addSkill();
              }
            }}
          />
          <button onClick={addSkill} className="apple-btn-secondary px-3">Add</button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {draft.skills.map((skill) => (
            <span
              key={skill}
              className="inline-flex items-center gap-1 rounded-full bg-[#f5f5f7] px-2.5 py-1 text-[11px] font-medium text-[#1d1d1f]"
            >
              {skill}
              <button type="button" onClick={() => removeSkill(skill)} className="text-[#86868b] hover:text-[#1d1d1f]">
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      </div>

      <div className="apple-card space-y-2.5">
        <h3 className="text-[12px] font-semibold text-[#1d1d1f]">Common Application Answers</h3>
        <div className="grid grid-cols-2 gap-2">
          <input className="apple-input" placeholder="Work Auth (Yes/No)" value={draft.workAuthorization} onChange={(e) => update('workAuthorization', e.target.value)} />
          <input className="apple-input" placeholder="Sponsorship (No/Yes)" value={draft.needsSponsorship} onChange={(e) => update('needsSponsorship', e.target.value)} />
          <input className="apple-input" placeholder="Relocate (Yes/No)" value={draft.willingToRelocate} onChange={(e) => update('willingToRelocate', e.target.value)} />
          <input className="apple-input" placeholder="Notice Period" value={draft.noticePeriod} onChange={(e) => update('noticePeriod', e.target.value)} />
        </div>
        <textarea
          className="apple-input min-h-[58px] resize-none"
          placeholder="1-line summary of your best project"
          value={draft.customAnswers.proudProject}
          onChange={(e) =>
            setDraft((prev) => ({
              ...prev,
              customAnswers: { ...prev.customAnswers, proudProject: e.target.value },
            }))
          }
        />
      </div>

      <button onClick={handleSave} className="apple-btn-primary w-full py-2.5">
        <Save className="h-3.5 w-3.5" />
        Save Profile
      </button>
    </div>
  );
}
