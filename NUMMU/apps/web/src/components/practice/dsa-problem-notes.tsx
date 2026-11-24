'use client';

import React, { useState, useEffect } from 'react';
import {
  StickyNote,
  Check,
  Trash2,
  Code2,
  Sparkles,
  X,
  Plus,
  Clock,
} from 'lucide-react';
import { notesService } from '@/services/notes.service';

export interface SavedProblemNote {
  problemSlug: string;
  problemTitle: string;
  difficulty?: string;
  topicName?: string;
  title: string;
  content: string;
  timeComplexity: string;
  spaceComplexity: string;
  updatedAt: string;
  backendNoteId?: string;
}

const DSA_NOTES_STORAGE_KEY = 'numu_dsa_problem_notes_v1';

export function getSavedDsaNotesMap(): Record<string, SavedProblemNote> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(DSA_NOTES_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) || {};
  } catch {
    return {};
  }
}

export function saveDsaNoteToMap(note: SavedProblemNote): Record<string, SavedProblemNote> {
  const current = getSavedDsaNotesMap();
  const next = { ...current, [note.problemSlug]: note };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(DSA_NOTES_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  }
  return next;
}

export function removeDsaNoteFromMap(problemSlug: string): Record<string, SavedProblemNote> {
  const current = getSavedDsaNotesMap();
  const next = { ...current };
  delete next[problemSlug];
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(DSA_NOTES_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }
  return next;
}

/**
 * 1. Full Notes Tab inside DSA Problem Workspace (`/dashboard/dsa/problems/[slug]`)
 */
export function DsaProblemNotesTab({
  problemSlug,
  problemTitle,
  difficulty,
  topicName,
  currentCode,
  selectedLang,
  onNoteCountChange,
}: {
  problemSlug: string;
  problemTitle: string;
  difficulty?: string;
  topicName?: string;
  currentCode?: string;
  selectedLang?: string;
  onNoteCountChange?: (hasNote: boolean) => void;
}) {
  const [noteTitle, setNoteTitle] = useState(`Notes: ${problemTitle}`);
  const [content, setContent] = useState('');
  const [timeComp, setTimeComp] = useState('O(N)');
  const [spaceComp, setSpaceComp] = useState('O(1)');
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [backendNoteId, setBackendNoteId] = useState<string | undefined>(undefined);
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    const map = getSavedDsaNotesMap();
    const existing = map[problemSlug];
    if (existing) {
      setNoteTitle(existing.title || `Notes: ${problemTitle}`);
      setContent(existing.content || '');
      setTimeComp(existing.timeComplexity || 'O(N)');
      setSpaceComp(existing.spaceComplexity || 'O(1)');
      setUpdatedAt(existing.updatedAt || null);
      setBackendNoteId(existing.backendNoteId);
      onNoteCountChange?.(Boolean(existing.content.trim()));
    } else {
      setNoteTitle(`Notes: ${problemTitle}`);
      setContent('');
      setTimeComp('O(N)');
      setSpaceComp('O(1)');
      setUpdatedAt(null);
      setBackendNoteId(undefined);
      onNoteCountChange?.(false);
    }
  }, [problemSlug, problemTitle, onNoteCountChange]);

  const handleInsertCurrentCode = () => {
    if (!currentCode) return;
    const block = `\n\n\`\`\`${selectedLang || 'code'}\n${currentCode.trim()}\n\`\`\``;
    setContent((prev) => `${prev}${block}`.trimStart());
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    setSaving(true);
    const nowLabel = new Date().toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    const formattedContent = [
      content.trim(),
      `\n---\nTime Complexity: ${timeComp} | Space Complexity: ${spaceComp}`,
    ].join('\n');

    let newBackendId = backendNoteId;
    try {
      if (backendNoteId) {
        const updated = await notesService.updateNote(backendNoteId, {
          title: noteTitle.trim() || `Notes: ${problemTitle}`,
          content: formattedContent,
          tags: ['DSA', ...(topicName ? [topicName] : []), ...(difficulty ? [difficulty] : [])],
        });
        newBackendId = updated.id;
      } else {
        const created = await notesService.createNote({
          title: noteTitle.trim() || `Notes: ${problemTitle}`,
          content: formattedContent,
          category: 'dsa',
          tags: ['DSA', ...(topicName ? [topicName] : []), ...(difficulty ? [difficulty] : [])],
          isPinned: false,
          color: 'emerald',
          linkedProblem: {
            title: problemTitle,
            href: `/dashboard/dsa/problems/${problemSlug}`,
          },
        });
        newBackendId = created.id;
      }
    } catch {
      // Saved locally in DSA notes map
    }

    const record: SavedProblemNote = {
      problemSlug,
      problemTitle,
      ...(difficulty ? { difficulty } : {}),
      ...(topicName ? { topicName } : {}),
      title: noteTitle.trim() || `Notes: ${problemTitle}`,
      content: content.trim(),
      timeComplexity: timeComp,
      spaceComplexity: spaceComp,
      updatedAt: nowLabel,
      ...(newBackendId ? { backendNoteId: newBackendId } : {}),
    };

    saveDsaNoteToMap(record);
    setUpdatedAt(nowLabel);
    setBackendNoteId(newBackendId);
    onNoteCountChange?.(true);
    setSaving(false);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2500);
  };

  const handleClearNote = async () => {
    if (backendNoteId) {
      try {
        await notesService.deleteNote(backendNoteId);
      } catch {
        // ignore
      }
    }
    removeDsaNoteFromMap(problemSlug);
    setContent('');
    setUpdatedAt(null);
    setBackendNoteId(undefined);
    onNoteCountChange?.(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <StickyNote className="w-4 h-4 text-emerald-600" />
            <h2 className="text-base font-extrabold text-slate-900">
              Personal Problem Notes &amp; Intuition
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Record your key pattern intuition, edge cases, and complexity analysis for{' '}
            <strong className="text-slate-700">{problemTitle}</strong>.
          </p>
        </div>

        {updatedAt && (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full shrink-0">
            <Clock className="w-3 h-3" />
            Saved {updatedAt}
          </span>
        )}
      </div>

      <form onSubmit={handleSave} className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Note Title
          </label>
          <input
            type="text"
            value={noteTitle}
            onChange={(e) => setNoteTitle(e.target.value)}
            placeholder={`Notes: ${problemTitle}`}
            className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 bg-slate-50/70 focus:bg-white focus:outline-none focus:border-emerald-600"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Time Complexity
            </label>
            <input
              type="text"
              value={timeComp}
              onChange={(e) => setTimeComp(e.target.value)}
              placeholder="e.g. O(N log N)"
              className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs font-mono text-slate-800 bg-slate-50/70 focus:bg-white focus:outline-none focus:border-emerald-600"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Space Complexity
            </label>
            <input
              type="text"
              value={spaceComp}
              onChange={(e) => setSpaceComp(e.target.value)}
              placeholder="e.g. O(N)"
              className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs font-mono text-slate-800 bg-slate-50/70 focus:bg-white focus:outline-none focus:border-emerald-600"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-bold text-slate-700">
              Approach, Edge Cases &amp; Key Takeaways
            </label>
            {currentCode && (
              <button
                type="button"
                onClick={handleInsertCurrentCode}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200/80 text-slate-700 text-[11px] font-bold transition-colors cursor-pointer"
              >
                <Code2 className="w-3 h-3 text-emerald-600" />
                <span>Insert Editor Code</span>
              </button>
            )}
          </div>
          <textarea
            rows={9}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={
              '1. Core Pattern / Intuition:\n- Why does a hash map / two-pointer / DP state work here?\n\n2. Corner Cases to Watch:\n- Empty array, negative numbers, duplicates, overflow...\n\n3. Walk-through Notes:'
            }
            className="w-full p-3.5 rounded-2xl border border-slate-200 text-xs leading-relaxed text-slate-800 bg-slate-50/50 focus:bg-white focus:outline-none focus:border-emerald-600 font-sans"
          />
        </div>

        <div className="flex items-center justify-between gap-3 pt-1">
          {updatedAt ? (
            <button
              type="button"
              onClick={handleClearNote}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete Note</span>
            </button>
          ) : (
            <span className="text-[11px] text-slate-400">
              Synced with your personal study notebook
            </span>
          )}

          <div className="flex items-center gap-2">
            {savedToast && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                <Check className="w-3.5 h-3.5" />
                Note Saved!
              </span>
            )}
            <button
              type="submit"
              disabled={saving || !content.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0b5c39] hover:bg-[#08482c] disabled:opacity-50 text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Save Problem Note'}</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

/**
 * 2. Quick Note Modal for DSA Curriculum Question Rows (`/dashboard/dsa`)
 */
export function DsaQuickNoteModal({
  problem,
  onClose,
  onSaved,
}: {
  problem: {
    slug: string;
    title: string;
    difficulty?: string;
    topicName?: string;
  } | null;
  onClose: () => void;
  onSaved: (slug: string, hasNote: boolean) => void;
}) {
  if (!problem) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 shrink-0">
              <StickyNote className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-extrabold text-slate-900 truncate">
                {problem.title}
              </h3>
              <p className="text-[11px] text-slate-500">
                Add or edit your personal revision note for this DSA problem
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6">
          <DsaProblemNotesTab
            problemSlug={problem.slug}
            problemTitle={problem.title}
            {...(problem.difficulty ? { difficulty: problem.difficulty } : {})}
            {...(problem.topicName ? { topicName: problem.topicName } : {})}
            onNoteCountChange={(hasNote) => onSaved(problem.slug, hasNote)}
          />
        </div>
      </div>
    </div>
  );
}
