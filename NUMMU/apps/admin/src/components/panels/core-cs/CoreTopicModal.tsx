'use client';

import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Layers, Sparkles } from 'lucide-react';
import {
  Modal,
  Button,
  FormField,
  Input,
  Textarea,
} from '@/components/ui/primitives';
import {
  slugifyCoreText,
  type CoreCustomField,
  type CoreCustomFieldType,
} from '@/lib/core-cs-defaults';

export interface TopicFormPayload {
  subjectId: string;
  title: string;
  slug: string;
  order: number;
  status: 'PUBLISHED' | 'DRAFT' | 'ARCHIVED';
  difficulty: 'MIXED' | 'EASY' | 'MEDIUM' | 'HARD';
  estimatedDuration: string;
  description: string;
  tags: string[];
  prerequisites: string[];
  learningOutcomes: string[];
  customFields: CoreCustomField[];
}

export function CoreTopicModal({
  open,
  onClose,
  editingTopic,
  defaultSubjectId,
  subjects,
  saving,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  editingTopic: any | null;
  defaultSubjectId: string;
  subjects: any[];
  saving: boolean;
  onSave: (payload: TopicFormPayload) => Promise<void> | void;
}) {
  const [subjectId, setSubjectId] = useState('');
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [order, setOrder] = useState<number>(1);
  const [status, setStatus] = useState<'PUBLISHED' | 'DRAFT' | 'ARCHIVED'>('PUBLISHED');
  const [difficulty, setDifficulty] = useState<'MIXED' | 'EASY' | 'MEDIUM' | 'HARD'>('MIXED');
  const [estimatedDuration, setEstimatedDuration] = useState('45 min');
  const [description, setDescription] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [prereqText, setPrereqText] = useState('');
  const [outcomesText, setOutcomesText] = useState('');
  const [customFields, setCustomFields] = useState<CoreCustomField[]>([]);

  useEffect(() => {
    if (!open) return;
    if (editingTopic) {
      setSubjectId(editingTopic.subjectId || defaultSubjectId || subjects[0]?.id || '');
      setTitle(editingTopic.title || '');
      setSlug(editingTopic.slug || '');
      setSlugTouched(true);
      setOrder(editingTopic.order ?? 1);
      setStatus(editingTopic.status || 'PUBLISHED');
      setDifficulty(editingTopic.difficulty || 'MIXED');
      setEstimatedDuration(editingTopic.estimatedDuration || '45 min');
      setDescription(editingTopic.description || '');
      setTagsText(Array.isArray(editingTopic.tags) ? editingTopic.tags.join(', ') : '');
      setPrereqText(
        Array.isArray(editingTopic.prerequisites) ? editingTopic.prerequisites.join(', ') : '',
      );
      setOutcomesText(
        Array.isArray(editingTopic.learningOutcomes)
          ? editingTopic.learningOutcomes.join('\n')
          : '',
      );
      setCustomFields(
        Array.isArray(editingTopic.customFields) ? [...editingTopic.customFields] : [],
      );
    } else {
      const targetSubjId = defaultSubjectId || subjects[0]?.id || '';
      const targetSubj = subjects.find((s) => s.id === targetSubjId);
      setSubjectId(targetSubjId);
      setTitle('');
      setSlug('');
      setSlugTouched(false);
      setOrder((targetSubj?.topics?.length || 0) + 1);
      setStatus('PUBLISHED');
      setDifficulty('MIXED');
      setEstimatedDuration('45 min');
      setDescription('');
      setTagsText('');
      setPrereqText('');
      setOutcomesText('');
      setCustomFields([]);
    }
  }, [open, editingTopic, defaultSubjectId, subjects]);

  const handleAddCustomField = () => {
    setCustomFields((prev) => [
      ...prev,
      {
        id: `tcf-${Date.now()}-${prev.length + 1}`,
        key: `field-${prev.length + 1}`,
        label: '',
        type: 'text',
        value: '',
      },
    ]);
  };

  const handleUpdateCustomField = (idx: number, patch: Partial<CoreCustomField>) => {
    setCustomFields((prev) =>
      prev.map((cf, i) => {
        if (i !== idx) return cf;
        const next = { ...cf, ...patch };
        if (patch.label !== undefined && (!cf.key || cf.key.startsWith('field-'))) {
          next.key = slugifyCoreText(patch.label) || cf.key;
        }
        return next;
      }),
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !subjectId) return;
    const cleanSlug = slugifyCoreText(slug || title);
    onSave({
      subjectId,
      title: title.trim(),
      slug: cleanSlug,
      order: Number(order) || 1,
      status,
      difficulty,
      estimatedDuration: estimatedDuration.trim() || '30 min',
      description: description.trim(),
      tags: tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      prerequisites: prereqText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      learningOutcomes: outcomesText
        .split('\n')
        .map((l) => l.trim().replace(/^[-•*]\s*/, ''))
        .filter(Boolean),
      customFields: customFields.filter((cf) => cf.label.trim() || cf.value.trim()),
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingTopic ? `Edit Syllabus Topic: ${editingTopic.title}` : 'Add New Syllabus Topic'}
      subtitle="Configure exact module metadata, learning outcomes, structure settings, and custom fields"
      maxWidth="max-w-3xl"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSubmit as any} loading={saving}>
            {editingTopic ? 'Save Topic Changes' : 'Create Topic'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Row 1: Parent Subject + Status + Difficulty */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-6">
            <FormField label="Parent Core CS Subject" required>
              <select
                value={subjectId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setSubjectId(nextId);
                  if (!editingTopic) {
                    const subj = subjects.find((s) => s.id === nextId);
                    setOrder((subj?.topics?.length || 0) + 1);
                  }
                }}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 bg-white focus:outline-none focus:border-[#0b5c39]"
                required
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    [{s.type}] {s.title}
                  </option>
                ))}
              </select>
            </FormField>
          </div>

          <div className="sm:col-span-3">
            <FormField label="Visibility Status">
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 bg-white focus:outline-none focus:border-[#0b5c39]"
              >
                <option value="PUBLISHED">Published (Live)</option>
                <option value="DRAFT">Draft (Hidden)</option>
                <option value="ARCHIVED">Archived</option>
              </select>
            </FormField>
          </div>

          <div className="sm:col-span-3">
            <FormField label="Difficulty Tier">
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as any)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 bg-white focus:outline-none focus:border-[#0b5c39]"
              >
                <option value="MIXED">Mixed (Easy–Hard)</option>
                <option value="EASY">Foundational (Easy)</option>
                <option value="MEDIUM">Intermediate (Medium)</option>
                <option value="HARD">Advanced (Hard)</option>
              </select>
            </FormField>
          </div>
        </div>

        {/* Row 2: Topic Title */}
        <FormField label="Topic / Module Title" required>
          <Input
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (!slugTouched) {
                setSlug(slugifyCoreText(e.target.value));
              }
            }}
            placeholder="e.g. Distributed Transactions, Lock Manager & MVCC"
            required
          />
        </FormField>

        {/* Row 3: Slug + Display Order + Estimated Duration */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-6">
            <FormField label="Topic URL Slug" required>
              <Input
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(e.target.value);
                }}
                placeholder="distributed-transactions-mvcc"
                required
              />
            </FormField>
          </div>
          <div className="sm:col-span-3">
            <FormField label="Display Order">
              <Input
                type="number"
                min={1}
                value={String(order)}
                onChange={(e) => setOrder(Math.max(1, Number(e.target.value) || 1))}
              />
            </FormField>
          </div>
          <div className="sm:col-span-3">
            <FormField label="Estimated Study Time">
              <Input
                value={estimatedDuration}
                onChange={(e) => setEstimatedDuration(e.target.value)}
                placeholder="45 min"
              />
            </FormField>
          </div>
        </div>

        {/* Row 4: Module Description */}
        <FormField
          label="Module Overview / Description"
          hint="Shown below the topic header in the syllabus roadmap"
        >
          <Textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Concise summary of what students will master in this module (e.g. Lock compatibility matrices, 2PL, deadlock detection, and snapshot isolation)..."
          />
        </FormField>

        {/* Row 5: Tags + Prerequisites */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField label="Key Syllabus Tags" hint="Comma-separated">
            <Input
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="MVCC, 2PL, Serializable, WAL"
            />
          </FormField>
          <FormField label="Prerequisites" hint="Comma-separated">
            <Input
              value={prereqText}
              onChange={(e) => setPrereqText(e.target.value)}
              placeholder="SQL Basics, Relational Tables"
            />
          </FormField>
        </div>

        {/* Row 6: Learning Outcomes */}
        <FormField
          label="Module Learning Outcomes"
          hint="One outcome per line"
        >
          <Textarea
            rows={3}
            value={outcomesText}
            onChange={(e) => setOutcomesText(e.target.value)}
            placeholder={
              'Compare Read Committed, Repeatable Read, and Serializable isolation.\nDiagnose deadlocks and lock waits in production SQL engines.'
            }
          />
        </FormField>

        {/* Row 7: Dynamic Custom Fields Builder */}
        <div className="p-4 rounded-2xl bg-slate-50/90 border border-slate-200/90 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#0b5c39]" />
              <div>
                <div className="text-xs font-extrabold text-slate-900">
                  Additional Custom Fields ({customFields.length})
                </div>
                <p className="text-[11px] text-slate-500">
                  Add extra structured attributes (e.g. Reference Book, Interview Weightage, Cheat Sheet URL, Syllabus Code).
                </p>
              </div>
            </div>

            <Button
              type="button"
              size="sm"
              variant="secondary"
              icon={Plus}
              onClick={handleAddCustomField}
            >
              Add New Field
            </Button>
          </div>

          {customFields.length === 0 ? (
            <div className="text-[11px] text-slate-400 italic py-1 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
              <span>No extra custom fields added yet. Click &ldquo;Add New Field&rdquo; to extend this topic&rsquo;s schema.</span>
            </div>
          ) : (
            <div className="space-y-2.5">
              {customFields.map((cf, idx) => (
                <div
                  key={cf.id}
                  className="p-3 rounded-xl bg-white border border-slate-200 space-y-2"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                    <div className="sm:col-span-5">
                      <Input
                        value={cf.label}
                        onChange={(e) => handleUpdateCustomField(idx, { label: e.target.value })}
                        placeholder="Field Label (e.g. Interview Weightage)"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <Input
                        value={cf.key}
                        onChange={(e) =>
                          handleUpdateCustomField(idx, { key: slugifyCoreText(e.target.value) })
                        }
                        placeholder="field-key"
                        className="font-mono text-[11px]"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <select
                        value={cf.type}
                        onChange={(e) =>
                          handleUpdateCustomField(idx, {
                            type: e.target.value as CoreCustomFieldType,
                          })
                        }
                        className="w-full h-9 px-2.5 rounded-xl border border-slate-200 text-xs bg-white text-slate-700"
                      >
                        <option value="text">Short Text</option>
                        <option value="textarea">Long Paragraph</option>
                        <option value="list">Bullet List</option>
                        <option value="code">Code / Formula</option>
                        <option value="url">Reference URL</option>
                      </select>
                    </div>
                    <div className="sm:col-span-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() =>
                          setCustomFields((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                        title="Remove Custom Field"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {cf.type === 'textarea' || cf.type === 'list' || cf.type === 'code' ? (
                    <Textarea
                      rows={cf.type === 'code' ? 3 : 2}
                      value={cf.value}
                      onChange={(e) => handleUpdateCustomField(idx, { value: e.target.value })}
                      placeholder={
                        cf.type === 'list'
                          ? 'One item per line...'
                          : cf.type === 'code'
                            ? 'Enter formula or snippet...'
                            : 'Enter field content...'
                      }
                      className={cf.type === 'code' ? 'font-mono text-xs' : ''}
                    />
                  ) : (
                    <Input
                      value={cf.value}
                      onChange={(e) => handleUpdateCustomField(idx, { value: e.target.value })}
                      placeholder={
                        cf.type === 'url'
                          ? 'https://...'
                          : 'Enter field value (e.g. High — Asked in 70% of Backend Interviews)'
                      }
                    />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </form>
    </Modal>
  );
}
