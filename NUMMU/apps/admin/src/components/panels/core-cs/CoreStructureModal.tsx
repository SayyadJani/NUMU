'use client';

import React, { useState, useEffect } from 'react';
import {
  ArrowUp,
  ArrowDown,
  Layers,
  BookOpen,
  CheckCircle2,
  FolderTree,
  Edit3,
} from 'lucide-react';
import { Modal, Button, Input } from '@/components/ui/primitives';
import {
  parseQuestionExplanation,
  serializeStructuredNote,
  slugifyCoreText,
} from '@/lib/core-cs-defaults';

export function CoreStructureModal({
  open,
  onClose,
  subjects,
  saving,
  onSaveStructure,
  onOpenSingleChapter,
}: {
  open: boolean;
  onClose: () => void;
  subjects: any[];
  saving: boolean;
  onSaveStructure: (
    nextSubjects: any[],
    diffPayload: {
      topics: Array<{ id: string; subjectId: string; order: number; title: string; slug: string }>;
      questions: Array<{
        id: string;
        topicId: string;
        order: number;
        difficulty: any;
        title: string;
        explanation: string;
      }>;
    },
  ) => Promise<void> | void;
  onOpenSingleChapter: (question: any, topicId: string) => void;
}) {
  const [draftSubjects, setDraftSubjects] = useState<any[]>([]);
  const [activeSubjFilter, setActiveSubjFilter] = useState<string>('ALL');

  useEffect(() => {
    if (!open) return;
    // Deep clone subjects -> topics -> questions for safe draft reorganization
    setDraftSubjects(JSON.parse(JSON.stringify(subjects || [])));
  }, [open, subjects]);

  const allTopicsFlat = draftSubjects.flatMap((s) =>
    (s.topics || []).map((t: any) => ({
      id: t.id,
      title: t.title,
      subjectId: s.id,
      subjectType: s.type,
    })),
  );

  const moveTopicOrder = (subjId: string, topicIdx: number, dir: -1 | 1) => {
    setDraftSubjects((prev) =>
      prev.map((s) => {
        if (s.id !== subjId) return s;
        const list = [...(s.topics || [])];
        const target = topicIdx + dir;
        if (target < 0 || target >= list.length) return s;
        const tmp = list[topicIdx];
        list[topicIdx] = list[target];
        list[target] = tmp;
        return {
          ...s,
          topics: list.map((t, idx) => ({ ...t, order: idx + 1 })),
        };
      }),
    );
  };

  const moveTopicToSubject = (topicId: string, fromSubjId: string, toSubjId: string) => {
    if (fromSubjId === toSubjId) return;
    setDraftSubjects((prev) => {
      let movedTopic: any = null;
      const stripped = prev.map((s) => {
        if (s.id !== fromSubjId) return s;
        const found = (s.topics || []).find((t: any) => t.id === topicId);
        if (found) movedTopic = { ...found, subjectId: toSubjId };
        return {
          ...s,
          topics: (s.topics || [])
            .filter((t: any) => t.id !== topicId)
            .map((t: any, i: number) => ({ ...t, order: i + 1 })),
        };
      });
      if (!movedTopic) return prev;
      return stripped.map((s) => {
        if (s.id !== toSubjId) return s;
        const nextTopics = [...(s.topics || []), movedTopic].map((t: any, i: number) => ({
          ...t,
          order: i + 1,
        }));
        return { ...s, topics: nextTopics };
      });
    });
  };

  const renameTopicInline = (subjId: string, topicId: string, newTitle: string) => {
    setDraftSubjects((prev) =>
      prev.map((s) =>
        s.id !== subjId
          ? s
          : {
              ...s,
              topics: (s.topics || []).map((t: any) =>
                t.id === topicId
                  ? { ...t, title: newTitle, slug: t.slug || slugifyCoreText(newTitle) }
                  : t,
              ),
            },
      ),
    );
  };

  const moveQuestionOrder = (subjId: string, topicId: string, qIdx: number, dir: -1 | 1) => {
    setDraftSubjects((prev) =>
      prev.map((s) => {
        if (s.id !== subjId) return s;
        return {
          ...s,
          topics: (s.topics || []).map((t: any) => {
            if (t.id !== topicId) return t;
            const list = [...(t.questions || [])];
            const target = qIdx + dir;
            if (target < 0 || target >= list.length) return t;
            const tmp = list[qIdx];
            list[qIdx] = list[target];
            list[target] = tmp;
            return {
              ...t,
              questions: list.map((q: any, i: number) => ({ ...q, order: i + 1 })),
            };
          }),
        };
      }),
    );
  };

  const moveQuestionToTopic = (questionId: string, fromTopicId: string, toTopicId: string) => {
    if (fromTopicId === toTopicId) return;
    setDraftSubjects((prev) => {
      let movedQ: any = null;
      const withoutQ = prev.map((s) => ({
        ...s,
        topics: (s.topics || []).map((t: any) => {
          if (t.id !== fromTopicId) return t;
          const found = (t.questions || []).find((q: any) => q.id === questionId);
          if (found) movedQ = { ...found, topicId: toTopicId };
          return {
            ...t,
            questions: (t.questions || [])
              .filter((q: any) => q.id !== questionId)
              .map((q: any, i: number) => ({ ...q, order: i + 1 })),
          };
        }),
      }));
      if (!movedQ) return prev;
      return withoutQ.map((s) => ({
        ...s,
        topics: (s.topics || []).map((t: any) => {
          if (t.id !== toTopicId) return t;
          const nextQs = [...(t.questions || []), movedQ].map((q: any, i: number) => ({
            ...q,
            order: i + 1,
          }));
          return { ...t, questions: nextQs };
        }),
      }));
    });
  };

  const updateQuestionInline = (
    topicId: string,
    questionId: string,
    patch: { title?: string; difficulty?: string; status?: 'PUBLISHED' | 'DRAFT' | 'ARCHIVED' },
  ) => {
    setDraftSubjects((prev) =>
      prev.map((s) => ({
        ...s,
        topics: (s.topics || []).map((t: any) => {
          if (t.id !== topicId) return t;
          return {
            ...t,
            questions: (t.questions || []).map((q: any) => {
              if (q.id !== questionId) return q;
              let nextExp = q.explanation;
              if (patch.status) {
                const parsed = parseQuestionExplanation(q.explanation, patch.title || q.title);
                nextExp = serializeStructuredNote({
                  ...parsed,
                  title: patch.title || q.title,
                  status: patch.status,
                });
              }
              return {
                ...q,
                ...(patch.title !== undefined ? { title: patch.title } : {}),
                ...(patch.difficulty !== undefined ? { difficulty: patch.difficulty } : {}),
                explanation: nextExp,
              };
            }),
          };
        }),
      })),
    );
  };

  const handleCommitStructure = () => {
    const topicsPayload: Array<{
      id: string;
      subjectId: string;
      order: number;
      title: string;
      slug: string;
    }> = [];
    const questionsPayload: Array<{
      id: string;
      topicId: string;
      order: number;
      difficulty: any;
      title: string;
      explanation: string;
    }> = [];

    draftSubjects.forEach((s) => {
      (s.topics || []).forEach((t: any, tIdx: number) => {
        topicsPayload.push({
          id: t.id,
          subjectId: s.id,
          order: tIdx + 1,
          title: t.title,
          slug: t.slug,
        });
        (t.questions || []).forEach((q: any, qIdx: number) => {
          questionsPayload.push({
            id: q.id,
            topicId: t.id,
            order: qIdx + 1,
            difficulty: (q.difficulty || 'MEDIUM').toUpperCase(),
            title: q.title,
            explanation: q.explanation || '',
          });
        });
      });
    });

    onSaveStructure(draftSubjects, { topics: topicsPayload, questions: questionsPayload });
  };

  const visibleSubjects =
    activeSubjFilter === 'ALL'
      ? draftSubjects
      : draftSubjects.filter((s) => s.id === activeSubjFilter);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Modify Core CS Curriculum Structure & Hierarchy"
      subtitle="Reorganize subjects, move syllabus topics across pillars, move or reorder chapters, and batch-edit titles, difficulty, or status."
      maxWidth="max-w-5xl"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button icon={CheckCircle2} loading={saving} onClick={handleCommitStructure}>
            Save Curriculum Structure
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {/* Filter Pill Bar */}
        <div className="flex items-center justify-between flex-wrap gap-2 bg-slate-50 p-3 rounded-2xl border border-slate-200">
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setActiveSubjFilter('ALL')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                activeSubjFilter === 'ALL'
                  ? 'bg-[#0b5c39] text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              All Subjects ({draftSubjects.length})
            </button>
            {draftSubjects.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setActiveSubjFilter(s.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                  activeSubjFilter === s.id
                    ? 'bg-[#0b5c39] text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                [{s.type}] {s.title}
              </button>
            ))}
          </div>

          <span className="text-[11px] text-slate-500 font-medium flex items-center gap-1.5">
            <FolderTree className="w-3.5 h-3.5 text-emerald-600" />
            <span>Changes apply atomically when you click Save Curriculum Structure</span>
          </span>
        </div>

        {/* Hierarchical Editor */}
        <div className="space-y-5 max-h-[62vh] overflow-y-auto pr-1">
          {visibleSubjects.map((subj) => (
            <div
              key={subj.id}
              className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-2xs"
            >
              <div className="px-4 py-3 bg-emerald-950 text-white flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-emerald-400" />
                  <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/30 text-[10px] font-extrabold uppercase text-emerald-200">
                    {subj.type}
                  </span>
                  <span className="text-sm font-extrabold">{subj.title}</span>
                </div>
                <span className="text-xs text-emerald-200 font-semibold">
                  {(subj.topics || []).length} topic(s)
                </span>
              </div>

              <div className="p-3.5 space-y-3 bg-slate-50/50">
                {!subj.topics || subj.topics.length === 0 ? (
                  <div className="p-4 text-center text-xs text-slate-400 bg-white rounded-xl border border-dashed border-slate-200">
                    No topics in this subject. Move a topic here using another topic&rsquo;s subject selector.
                  </div>
                ) : (
                  subj.topics.map((topic: any, tIdx: number) => (
                    <div
                      key={topic.id}
                      className="rounded-2xl border border-slate-200 bg-white overflow-hidden"
                    >
                      {/* Topic Row */}
                      <div className="p-3 bg-slate-50 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          <BookOpen className="w-4 h-4 text-[#0b5c39] shrink-0" />
                          <span className="text-[11px] font-mono font-bold text-slate-400 shrink-0">
                            M{tIdx + 1}
                          </span>
                          <Input
                            value={topic.title}
                            onChange={(e) => renameTopicInline(subj.id, topic.id, e.target.value)}
                            className="font-bold text-xs bg-white"
                          />
                        </div>

                        <div className="flex items-center gap-2 shrink-0 flex-wrap">
                          <select
                            value={subj.id}
                            onChange={(e) => moveTopicToSubject(topic.id, subj.id, e.target.value)}
                            className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-slate-700"
                            title="Move Topic to Another Subject"
                          >
                            {draftSubjects.map((s) => (
                              <option key={s.id} value={s.id}>
                                Subject: {s.type}
                              </option>
                            ))}
                          </select>

                          <button
                            type="button"
                            disabled={tIdx === 0}
                            onClick={() => moveTopicOrder(subj.id, tIdx, -1)}
                            className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-35 cursor-pointer"
                            title="Move Module Up"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={tIdx === subj.topics.length - 1}
                            onClick={() => moveTopicOrder(subj.id, tIdx, 1)}
                            className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-35 cursor-pointer"
                            title="Move Module Down"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Chapters inside Topic */}
                      <div className="divide-y divide-slate-100 p-2">
                        {!topic.questions || topic.questions.length === 0 ? (
                          <div className="p-3 text-center text-[11px] text-slate-400">
                            No chapters inside this module.
                          </div>
                        ) : (
                          topic.questions.map((q: any, qIdx: number) => {
                            const parsed = parseQuestionExplanation(q.explanation, q.title);
                            const qStatus = parsed.status || 'PUBLISHED';
                            return (
                              <div
                                key={q.id}
                                className="py-2 px-2.5 flex flex-col xl:flex-row xl:items-center justify-between gap-2 hover:bg-slate-50 rounded-xl"
                              >
                                <div className="flex items-center gap-2 flex-1 min-w-0">
                                  <span className="text-[11px] font-mono text-slate-400 w-6 shrink-0">
                                    {tIdx + 1}.{qIdx + 1}
                                  </span>
                                  <Input
                                    value={q.title}
                                    onChange={(e) =>
                                      updateQuestionInline(topic.id, q.id, {
                                        title: e.target.value,
                                      })
                                    }
                                    className="text-xs"
                                  />
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                                  <select
                                    value={(q.difficulty || 'MEDIUM').toUpperCase()}
                                    onChange={(e) =>
                                      updateQuestionInline(topic.id, q.id, {
                                        difficulty: e.target.value,
                                      })
                                    }
                                    className="h-8 px-2 rounded-lg border border-slate-200 bg-white text-[11px] font-bold text-slate-700"
                                  >
                                    <option value="EASY">EASY</option>
                                    <option value="MEDIUM">MEDIUM</option>
                                    <option value="HARD">HARD</option>
                                  </select>

                                  <select
                                    value={qStatus}
                                    onChange={(e) =>
                                      updateQuestionInline(topic.id, q.id, {
                                        status: e.target.value as any,
                                      })
                                    }
                                    className="h-8 px-2 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-slate-700"
                                  >
                                    <option value="PUBLISHED">Published</option>
                                    <option value="DRAFT">Draft</option>
                                    <option value="ARCHIVED">Archived</option>
                                  </select>

                                  <select
                                    value={topic.id}
                                    onChange={(e) =>
                                      moveQuestionToTopic(q.id, topic.id, e.target.value)
                                    }
                                    className="h-8 px-2 rounded-lg border border-slate-200 bg-white text-[11px] text-slate-700 max-w-[180px]"
                                    title="Move Chapter to Another Syllabus Topic"
                                  >
                                    {allTopicsFlat.map((at) => (
                                      <option key={at.id} value={at.id}>
                                        [{at.subjectType}] {at.title.slice(0, 26)}
                                      </option>
                                    ))}
                                  </select>

                                  <button
                                    type="button"
                                    disabled={qIdx === 0}
                                    onClick={() => moveQuestionOrder(subj.id, topic.id, qIdx, -1)}
                                    className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-500 hover:text-slate-800 disabled:opacity-35 cursor-pointer"
                                  >
                                    <ArrowUp className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={qIdx === topic.questions.length - 1}
                                    onClick={() => moveQuestionOrder(subj.id, topic.id, qIdx, 1)}
                                    className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-500 hover:text-slate-800 disabled:opacity-35 cursor-pointer"
                                  >
                                    <ArrowDown className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onClose();
                                      onOpenSingleChapter(q, topic.id);
                                    }}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-bold cursor-pointer"
                                    title="Open Full Chapter Studio"
                                  >
                                    <Edit3 className="w-3 h-3" />
                                    <span>Modify</span>
                                  </button>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
}
