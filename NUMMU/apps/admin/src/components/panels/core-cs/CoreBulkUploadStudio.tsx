'use client';

import React, { useState, useMemo } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Download,
  Edit3,
  FileCode,
  FileSpreadsheet,
  FileText,
  Layers,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
  XCircle,
} from 'lucide-react';
import { adminApi } from '@/lib/api';
import { Button, FormField, Input, Textarea } from '@/components/ui/primitives';
import {
  buildSectionsFromPayload,
  serializeStructuredNote,
  slugifyCoreText,
  type CoreCustomField,
} from '@/lib/core-cs-defaults';
import {
  SAMPLE_CORE_BULK_JSON,
  SAMPLE_CORE_DOC_TEMPLATE,
  autoFixAllBulkCoreItems,
  autoFixBulkCoreItem,
  extractTextFromDocxArrayBuffer,
  extractTextFromLegacyDocBuffer,
  extractTextFromPdfArrayBuffer,
  fileToBase64,
  parseDocumentTextToStagedItems,
  parseJsonToStagedItems,
  validateBulkCoreItems,
  type CoreSubjectPillar,
  type StagedBulkCoreItem,
} from '@/lib/core-cs-parser';
import { CoreChapterStudio, type ChapterStudioSavePayload } from './CoreChapterStudio';

export function CoreBulkUploadStudio({
  open,
  subjects,
  defaultSubjectType,
  defaultTopicId,
  onClose,
  onImportItems,
  onNotify,
}: {
  open: boolean;
  subjects: any[];
  defaultSubjectType: CoreSubjectPillar;
  defaultTopicId?: string | undefined;
  onClose: () => void;
  onImportItems: (
    items: StagedBulkCoreItem[],
    duplicateMode: 'update' | 'skip' | 'create_copy',
    keepStudioOpen?: boolean | undefined,
  ) => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}) {
  const [step, setStep] = useState<'upload' | 'review'>('upload');
  const [inputMode, setInputMode] = useState<'file' | 'paste'>('file');

  // Default Hierarchy Target for Uploaded Files
  const [targetSubjectType, setTargetSubjectType] =
    useState<CoreSubjectPillar>(defaultSubjectType || 'DBMS');
  const [targetTopicId, setTargetTopicId] = useState<string>(defaultTopicId || '');
  const [customTopicTitle, setCustomTopicTitle] = useState<string>('');

  // File / Paste State
  const [uploadedFileNames, setUploadedFileNames] = useState<string[]>([]);
  const [rawPasteText, setRawPasteText] = useState('');
  const [parsingFile, setParsingFile] = useState(false);
  const [extractedPreviewText, setExtractedPreviewText] = useState('');
  const [showRawTextModal, setShowRawTextModal] = useState(false);

  // Staged Review State
  const [stagedItems, setStagedItems] = useState<StagedBulkCoreItem[]>([]);
  const [activeEditTempId, setActiveEditTempId] = useState<string | null>(null);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'errors' | 'warnings' | 'valid'>('all');
  const [duplicateMode, setDuplicateMode] = useState<'update' | 'skip' | 'create_copy'>('update');
  const [importing, setImporting] = useState(false);

  // Batch Override Controls on Selected Staged Items
  const [batchSubject, setBatchSubject] = useState<string>('');
  const [batchTopicTitle, setBatchTopicTitle] = useState<string>('');
  const [batchDifficulty, setBatchDifficulty] = useState<string>('');

  // Full Studio Override for Single Staged Item
  const [fullStudioItem, setFullStudioItem] = useState<StagedBulkCoreItem | null>(null);

  const matchingSubjectObj = useMemo(
    () => subjects.find((s) => s.type === targetSubjectType) || subjects[0],
    [subjects, targetSubjectType],
  );

  const subjectTopics = useMemo(
    () => matchingSubjectObj?.topics || [],
    [matchingSubjectObj],
  );

  const activeStagedItem = useMemo(
    () => stagedItems.find((it) => it.tempId === activeEditTempId) || stagedItems[0] || null,
    [stagedItems, activeEditTempId],
  );

  if (!open) return null;

  const getDefaultsForParser = (fileName?: string) => {
    const selectedTopic = subjectTopics.find((t: any) => t.id === targetTopicId);
    const resolvedTopicTitle =
      customTopicTitle.trim() ||
      selectedTopic?.title ||
      `${matchingSubjectObj?.title || targetSubjectType} Core Module`;
    return {
      subjectType: targetSubjectType,
      subjectTitle: matchingSubjectObj?.title,
      topicId: customTopicTitle.trim() ? undefined : selectedTopic?.id,
      topicTitle: resolvedTopicTitle,
      topicSlug: customTopicTitle.trim()
        ? slugifyCoreText(customTopicTitle.trim())
        : selectedTopic?.slug,
      fileName,
    };
  };

  // ── Download Sample Templates ──────────────────────────────────────────────

  const downloadTemplate = (kind: 'json' | 'doc') => {
    if (typeof window === 'undefined') return;
    const content =
      kind === 'json'
        ? JSON.stringify(SAMPLE_CORE_BULK_JSON, null, 2)
        : SAMPLE_CORE_DOC_TEMPLATE;
    const mime = kind === 'json' ? 'application/json' : 'text/plain;charset=utf-8';
    const ext = kind === 'json' ? 'core-cs-bulk-template.json' : 'core-cs-bulk-template.txt';
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = ext;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // ── Extract & Parse Uploaded File(s) (.json, .docx, .doc, .pdf, .md, .txt) ──

  const extractSingleFileText = async (file: File): Promise<{ text: string; isJson: boolean }> => {
    const lower = file.name.toLowerCase();
    if (lower.endsWith('.json')) {
      return { text: await file.text(), isJson: true };
    }

    // Try backend Node zlib parser first (handles large PDFs/DOCX/DOC cleanly)
    try {
      const b64 = await fileToBase64(file);
      const serverRes = await adminApi.parseCoreDocument({
        fileName: file.name,
        mimeType: file.type,
        base64Content: b64,
      });
      if (serverRes?.extractedText && serverRes.extractedText.trim().length > 0) {
        return {
          text: serverRes.extractedText,
          isJson: serverRes.sourceFormat === 'JSON',
        };
      }
    } catch {
      // Automatic fallback to native client-side binary extractors when backend/DB is offline
    }

    const buf = await file.arrayBuffer();
    if (lower.endsWith('.docx')) {
      const txt = await extractTextFromDocxArrayBuffer(buf);
      return { text: txt, isJson: false };
    }
    if (lower.endsWith('.doc') || lower.endsWith('.rtf')) {
      const txt = extractTextFromLegacyDocBuffer(buf);
      return { text: txt, isJson: false };
    }
    if (lower.endsWith('.pdf')) {
      const txt = await extractTextFromPdfArrayBuffer(buf);
      return { text: txt, isJson: false };
    }
    return { text: await file.text(), isJson: false };
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);

    try {
      setParsingFile(true);
      const parsedAccum: StagedBulkCoreItem[] = [];
      const rawTexts: string[] = [];
      const names: string[] = [];

      for (const file of files) {
        names.push(file.name);
        const { text, isJson } = await extractSingleFileText(file);
        rawTexts.push(`/* === ${file.name} === */\n${text}`);
        const defaults = getDefaultsForParser(file.name);

        if (isJson) {
          const items = parseJsonToStagedItems(text, defaults);
          parsedAccum.push(...items);
        } else {
          if (!text.trim()) {
            throw new Error(
              `No readable text stream found in "${file.name}". If this is a scanned image PDF, please upload a text-based PDF, DOCX, or JSON.`,
            );
          }
          const items = parseDocumentTextToStagedItems(text, defaults);
          parsedAccum.push(...items);
        }
      }

      if (parsedAccum.length === 0) {
        onNotify('No chapters or topics could be parsed from the uploaded file(s).', 'error');
        return;
      }

      const validated = validateBulkCoreItems(parsedAccum, subjects);
      setUploadedFileNames(names);
      setExtractedPreviewText(rawTexts.join('\n\n'));
      setStagedItems(validated);
      setActiveEditTempId(validated[0]?.tempId || null);
      setStep('review');
      onNotify(
        `Parsed ${validated.length} chapter(s) from ${names.join(', ')} — review & modify below before importing!`,
      );
    } catch (err: any) {
      onNotify(err.message || 'Failed to parse uploaded document', 'error');
    } finally {
      setParsingFile(false);
      e.target.value = '';
    }
  };

  const handleParsePastedContent = () => {
    const trimmed = rawPasteText.trim();
    if (!trimmed) {
      onNotify('Paste JSON or structured document text first', 'error');
      return;
    }
    try {
      setParsingFile(true);
      const defaults = getDefaultsForParser('Pasted Content');
      let items: StagedBulkCoreItem[] = [];
      if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
        items = parseJsonToStagedItems(trimmed, defaults);
      } else {
        items = parseDocumentTextToStagedItems(trimmed, defaults);
      }

      if (items.length === 0) {
        onNotify('Could not detect any chapters in pasted content', 'error');
        return;
      }

      const validated = validateBulkCoreItems(items, subjects);
      setUploadedFileNames(['Pasted Input']);
      setExtractedPreviewText(trimmed);
      setStagedItems(validated);
      setActiveEditTempId(validated[0]?.tempId || null);
      setStep('review');
      onNotify(`Parsed ${validated.length} chapter(s) for review!`);
    } catch (err: any) {
      onNotify(`Parse error: ${err.message || 'Invalid JSON / format'}`, 'error');
    } finally {
      setParsingFile(false);
    }
  };

  // ── Staged Item Mutation, Auto-Fix & Re-Validation ─────────────────────────

  const updateStagedItem = (tempId: string, patch: Partial<StagedBulkCoreItem>) => {
    setStagedItems((prev) => {
      const updated = prev.map((it) => {
        if (it.tempId !== tempId) return it;
        const next = { ...it, ...patch };
        if (patch.topicTitle !== undefined && patch.topicSlug === undefined) {
          next.topicSlug = slugifyCoreText(patch.topicTitle);
          next.topicId = undefined;
        }
        if (patch.title !== undefined && patch.slug === undefined) {
          next.slug = slugifyCoreText(patch.title);
        }
        next.contentSections = buildSectionsFromPayload(
          {
            detailedExplanation: next.detailedExplanation,
            keyPoints: next.keyPoints,
            codeExamples: next.codeExamples,
            comparisonTables: next.comparisonTables,
            interviewTip: next.interviewTip,
            customFields: next.customFields,
          },
          next.title,
        );
        return next;
      });
      return validateBulkCoreItems(updated, subjects);
    });
  };

  const handleAutoFixSingle = (tempId: string) => {
    setStagedItems((prev) => {
      const next = prev.map((it, i) =>
        it.tempId === tempId ? autoFixBulkCoreItem(it, i + 1) : it,
      );
      return validateBulkCoreItems(next, subjects);
    });
    onNotify('Auto-fixed mistakes on selected chapter!');
  };

  const handleAutoFixAll = () => {
    const fixed = autoFixAllBulkCoreItems(stagedItems, subjects);
    setStagedItems(fixed);
    onNotify(`Auto-fixed formatting, slugs, summaries & quiz options across all ${fixed.length} items!`);
  };

  const handleApplyBatchOverrides = () => {
    if (!batchSubject && !batchTopicTitle.trim() && !batchDifficulty) return;
    setStagedItems((prev) => {
      const next = prev.map((it) => {
        if (!it.selected) return it;
        return {
          ...it,
          ...(batchSubject ? { subjectType: batchSubject as CoreSubjectPillar } : {}),
          ...(batchTopicTitle.trim()
            ? {
                topicTitle: batchTopicTitle.trim(),
                topicSlug: slugifyCoreText(batchTopicTitle.trim()),
                topicId: undefined,
              }
            : {}),
          ...(batchDifficulty ? { difficulty: batchDifficulty as any } : {}),
        };
      });
      return validateBulkCoreItems(next, subjects);
    });
    setBatchSubject('');
    setBatchTopicTitle('');
    setBatchDifficulty('');
    onNotify('Applied bulk overrides to all selected items');
  };

  const handleSaveFromFullStudio = (payload: ChapterStudioSavePayload) => {
    if (!fullStudioItem) return;
    const parsedBack = JSON.parse(payload.serializedExplanation);
    const matchedTopic = subjects
      .flatMap((s) => (s.topics || []).map((t: any) => ({ ...t, _subjType: s.type })))
      .find((t: any) => t.id === payload.topicId);

    setStagedItems((prev) => {
      const next = prev.map((it) =>
        it.tempId !== fullStudioItem.tempId
          ? it
          : {
              ...it,
              ...(matchedTopic
                ? {
                    subjectType: matchedTopic._subjType as CoreSubjectPillar,
                    topicId: matchedTopic.id,
                    topicTitle: matchedTopic.title,
                    topicSlug: matchedTopic.slug,
                  }
                : {}),
              title: payload.title,
              slug: payload.slug,
              difficulty: payload.difficulty,
              status: payload.status,
              readTime: payload.readTime,
              xpReward: payload.xpReward,
              tags: payload.tags,
              prerequisites: payload.prerequisites,
              summary: payload.summary,
              detailedExplanation: parsedBack.detailedExplanation || [],
              keyPoints: parsedBack.keyPoints || [],
              codeExamples: parsedBack.codeExamples || [],
              comparisonTables: parsedBack.comparisonTables || [],
              interviewTip: parsedBack.interviewTip || '',
              customFields: parsedBack.customFields || [],
              contentSections: payload.contentSections,
              passThreshold: payload.passThreshold,
              quizQuestions: payload.quizQuestions,
            },
      );
      return validateBulkCoreItems(next, subjects);
    });
    setFullStudioItem(null);
    onNotify(`Updated staged chapter "${payload.title}"`);
  };

  // ── Import Handlers (Bulk Selected OR Single Item) ─────────────────────────

  const handleBulkImportSelected = async () => {
    const selected = stagedItems.filter((it) => it.selected);
    if (selected.length === 0) {
      onNotify('Select at least one chapter to import', 'error');
      return;
    }
    const blocking = selected.filter((it) => it.errors.length > 0);
    if (blocking.length > 0) {
      onNotify(
        `${blocking.length} selected item(s) still have mistakes. Click "Auto-Fix All Mistakes" or edit them before importing.`,
        'error',
      );
      return;
    }

    try {
      setImporting(true);
      await onImportItems(selected, duplicateMode, false);
    } finally {
      setImporting(false);
    }
  };

  const handleImportSingleStagedRow = async (item: StagedBulkCoreItem) => {
    if (item.errors.length > 0) {
      onNotify('Fix mistakes on this chapter first (or click Auto-Fix)', 'error');
      return;
    }
    try {
      setImporting(true);
      await onImportItems([item], duplicateMode, true);
      const remaining = stagedItems.filter((it) => it.tempId !== item.tempId);
      setStagedItems(remaining);
      if (remaining.length === 0) {
        onClose();
      } else if (activeEditTempId === item.tempId) {
        setActiveEditTempId(remaining[0]?.tempId || null);
      }
    } finally {
      setImporting(false);
    }
  };

  const errorCount = stagedItems.filter((i) => i.errors.length > 0).length;
  const warningCount = stagedItems.filter(
    (i) => i.errors.length === 0 && i.warnings.length > 0,
  ).length;
  const validCount = stagedItems.filter((i) => i.errors.length === 0).length;
  const selectedCount = stagedItems.filter((i) => i.selected).length;
  const newTopicsCount = new Set(
    stagedItems
      .filter((i) => i.willCreateTopic && i.selected)
      .map((i) => `${i.subjectType}::${i.topicSlug}`),
  ).size;

  const filteredList = stagedItems.filter((it) => {
    if (reviewFilter === 'errors') return it.errors.length > 0;
    if (reviewFilter === 'warnings') return it.warnings.length > 0;
    if (reviewFilter === 'valid') return it.errors.length === 0;
    return true;
  });

  // If Full Studio is open for a single staged item, render it on top
  if (fullStudioItem) {
    const serialized = serializeStructuredNote({
      title: fullStudioItem.title,
      slug: fullStudioItem.slug,
      status: fullStudioItem.status,
      xpReward: fullStudioItem.xpReward,
      prerequisites: fullStudioItem.prerequisites,
      readTime: fullStudioItem.readTime,
      tags: fullStudioItem.tags,
      summary: fullStudioItem.summary,
      detailedExplanation: fullStudioItem.detailedExplanation,
      keyPoints: fullStudioItem.keyPoints,
      codeExamples: fullStudioItem.codeExamples,
      comparisonTables: fullStudioItem.comparisonTables,
      interviewTip: fullStudioItem.interviewTip,
      customFields: fullStudioItem.customFields,
      contentSections: fullStudioItem.contentSections,
      passThreshold: fullStudioItem.passThreshold,
      quizQuestions: fullStudioItem.quizQuestions,
    });

    return (
      <CoreChapterStudio
        open={true}
        modeLabel={`Modify Staged Bulk Item: ${fullStudioItem.title}`}
        initialQuestion={{
          ...fullStudioItem,
          explanation: serialized,
        }}
        defaultTopicId={fullStudioItem.topicId || subjectTopics[0]?.id || ''}
        subjects={subjects}
        saving={false}
        onClose={() => setFullStudioItem(null)}
        onSave={handleSaveFromFullStudio}
      />
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-50 overflow-y-auto flex flex-col">
      {/* Top Sticky Header */}
      <div className="sticky top-0 z-20 bg-white border-b border-slate-200 px-6 py-3.5 flex flex-wrap items-center justify-between gap-4 shadow-2xs">
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            icon={ArrowLeft}
            onClick={() => (step === 'review' ? setStep('upload') : onClose())}
          >
            {step === 'review' ? 'Back to File Upload' : 'Back to Core CS'}
          </Button>
          <div className="h-6 w-px bg-slate-200 hidden sm:block" />
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              Core CS Bulk Upload, Parse &amp; Content Review Workbench
            </h2>
            <p className="text-xs text-slate-500">
              Upload <strong>DOCX, DOC, PDF, or JSON</strong> → Parse into Core CS schema → Auto-fix mistakes &amp; edit single or all → Import in one click
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {step === 'review' && (
            <>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                icon={Wand2}
                onClick={handleAutoFixAll}
              >
                Auto-Fix All Mistakes
              </Button>
              <Button
                type="button"
                icon={CheckCircle2}
                loading={importing}
                onClick={handleBulkImportSelected}
              >
                Bulk Import Selected ({selectedCount}) in One Click
              </Button>
            </>
          )}
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>

      {/* ══ STEP 1: File Upload (DOCX / DOC / PDF / JSON) or Paste ══ */}
      {step === 'upload' && (
        <div className="max-w-5xl w-full mx-auto p-6 space-y-6">
          {/* Default Destination Selector */}
          <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-2xs space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#0b5c39]" />
                  <span>1. Default Target Core Subject &amp; Syllabus Module</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Used when an uploaded document doesn&rsquo;t explicitly declare <code>Subject:</code> or <code>Topic:</code> headers (you can still change any item after parsing).
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  icon={Download}
                  onClick={() => downloadTemplate('json')}
                >
                  JSON Template
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  icon={Download}
                  onClick={() => downloadTemplate('doc')}
                >
                  DOC / Text Format Guide
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <FormField label="Default Core CS Subject">
                <select
                  value={targetSubjectType}
                  onChange={(e) => {
                    const nextType = e.target.value as CoreSubjectPillar;
                    setTargetSubjectType(nextType);
                    const nextSubj = subjects.find((s) => s.type === nextType);
                    setTargetTopicId(nextSubj?.topics?.[0]?.id || '');
                  }}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 bg-white"
                >
                  <option value="DBMS">DBMS (Database &amp; SQL)</option>
                  <option value="OS">OS (Operating Systems)</option>
                  <option value="CN">CN (Computer Networks)</option>
                  <option value="OOPS">OOPS (Object-Oriented CS)</option>
                </select>
              </FormField>

              <FormField label="Existing Syllabus Topic">
                <select
                  value={targetTopicId}
                  onChange={(e) => {
                    setTargetTopicId(e.target.value);
                    if (e.target.value) setCustomTopicTitle('');
                  }}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 bg-white"
                >
                  <option value="">Auto-detect from file or create new</option>
                  {subjectTopics.map((t: any) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField label="Or New Topic Name (Optional)">
                <Input
                  value={customTopicTitle}
                  onChange={(e) => setCustomTopicTitle(e.target.value)}
                  placeholder="e.g. Query Optimization & Joins"
                />
              </FormField>
            </div>
          </div>

          {/* Upload vs Paste Card */}
          <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-2xs space-y-5">
            <div className="flex items-center justify-between flex-wrap gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setInputMode('file')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                    inputMode === 'file'
                      ? 'bg-[#0b5c39] text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                  }`}
                >
                  Upload File (.DOCX, .DOC, .PDF, .JSON)
                </button>
                <button
                  type="button"
                  onClick={() => setInputMode('paste')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                    inputMode === 'paste'
                      ? 'bg-[#0b5c39] text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                  }`}
                >
                  Paste JSON or Lecture Notes
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setInputMode('paste');
                    setRawPasteText(JSON.stringify(SAMPLE_CORE_BULK_JSON, null, 2));
                  }}
                  className="text-xs font-bold text-emerald-700 hover:underline cursor-pointer"
                >
                  Load Sample JSON
                </button>
                <span className="text-slate-300">|</span>
                <button
                  type="button"
                  onClick={() => {
                    setInputMode('paste');
                    setRawPasteText(SAMPLE_CORE_DOC_TEMPLATE);
                  }}
                  className="text-xs font-bold text-emerald-700 hover:underline cursor-pointer"
                >
                  Load Sample DOC/Text
                </button>
              </div>
            </div>

            {inputMode === 'file' ? (
              <label className="block border-2 border-dashed border-emerald-300 hover:border-[#0b5c39] bg-emerald-50/30 hover:bg-emerald-50/60 transition-all rounded-3xl p-10 text-center cursor-pointer">
                <input
                  type="file"
                  multiple
                  accept=".json,.docx,.doc,.rtf,.pdf,.txt,.md"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <div className="max-w-md mx-auto space-y-3">
                  <div className="w-14 h-14 rounded-2xl bg-[#0b5c39] text-white flex items-center justify-center mx-auto shadow-sm">
                    {parsingFile ? (
                      <Loader2 className="w-7 h-7 animate-spin" />
                    ) : (
                      <Upload className="w-7 h-7" />
                    )}
                  </div>
                  <div className="text-sm font-black text-slate-900">
                    {parsingFile
                      ? 'Extracting & Parsing Document Structure...'
                      : 'Click to Select DOCX, DOC, PDF, or JSON File(s)'}
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Supports Word documents (<code>.docx</code>, <code>.doc</code>), PDF notes (<code>.pdf</code>), structured <code>.json</code> arrays/hierarchies, and Markdown (<code>.md</code> / <code>.txt</code>). Tables, code blocks, bullet points, custom fields, and MCQs are automatically extracted for review!
                  </p>
                  <div className="flex items-center justify-center gap-2 pt-2 flex-wrap">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-slate-700">
                      <FileText className="w-3.5 h-3.5 text-blue-600" /> Word (.docx / .doc)
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-slate-700">
                      <FileSpreadsheet className="w-3.5 h-3.5 text-rose-600" /> PDF (.pdf)
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-slate-700">
                      <FileCode className="w-3.5 h-3.5 text-emerald-600" /> JSON (.json)
                    </span>
                  </div>
                </div>
              </label>
            ) : (
              <div className="space-y-3">
                <Textarea
                  rows={14}
                  value={rawPasteText}
                  onChange={(e) => setRawPasteText(e.target.value)}
                  placeholder="Paste a JSON array/object OR structured document text (Subject:, Topic:, Chapter 1:, Summary:, Explanation:, Code, Quiz Q1...)..."
                  className="font-mono text-xs"
                />
                <div className="flex justify-end">
                  <Button
                    type="button"
                    icon={Sparkles}
                    loading={parsingFile}
                    onClick={handleParsePastedContent}
                  >
                    Parse &amp; Review Content
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ══ STEP 2: Interactive Review, Mistake Auto-Fix & Single/Bulk Edit Workbench ══ */}
      {step === 'review' && (
        <div className="flex-1 max-w-[1520px] w-full mx-auto p-5 space-y-4">
          {/* Summary & Batch Action Bar */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="px-3 py-1 rounded-xl bg-slate-100 text-slate-800 font-extrabold">
                  Parsed: {stagedItems.length} Chapter(s)
                </span>
                <span className="px-3 py-1 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 font-extrabold">
                  Ready: {validCount}
                </span>
                <span
                  className={`px-3 py-1 rounded-xl font-extrabold border ${
                    errorCount > 0
                      ? 'bg-rose-50 text-rose-800 border-rose-200'
                      : 'bg-slate-50 text-slate-500 border-slate-200'
                  }`}
                >
                  Mistakes to Fix: {errorCount}
                </span>
                <span className="px-3 py-1 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 font-extrabold">
                  Warnings: {warningCount}
                </span>
                {newTopicsCount > 0 && (
                  <span className="px-3 py-1 rounded-xl bg-sky-50 text-sky-800 border border-sky-200 font-bold">
                    +{newTopicsCount} New Topic(s)
                  </span>
                )}
                {uploadedFileNames.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowRawTextModal((v) => !v)}
                    className="text-xs font-bold text-emerald-700 hover:underline cursor-pointer ml-1"
                  >
                    {showRawTextModal ? 'Hide Extracted Source' : 'View Extracted Source'}
                  </button>
                )}
              </div>

              {/* Quick Single Content Selector + Duplicate Strategy */}
              <div className="flex items-center gap-2 flex-wrap">
                <select
                  value={activeStagedItem?.tempId || ''}
                  onChange={(e) => setActiveEditTempId(e.target.value)}
                  className="h-9 px-3 rounded-xl border border-emerald-300 bg-emerald-50/50 text-xs font-bold text-emerald-950 max-w-[260px]"
                  title="Jump directly to any single parsed chapter to modify it"
                >
                  {stagedItems.map((it, idx) => (
                    <option key={it.tempId} value={it.tempId}>
                      Modify #{idx + 1}: {it.title?.slice(0, 32) || 'Untitled'}
                    </option>
                  ))}
                </select>

                <select
                  value={duplicateMode}
                  onChange={(e) => setDuplicateMode(e.target.value as any)}
                  className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700"
                >
                  <option value="update">If Duplicate: Update Existing</option>
                  <option value="skip">If Duplicate: Skip</option>
                  <option value="create_copy">If Duplicate: Import as Copy</option>
                </select>
              </div>
            </div>

            {showRawTextModal && (
              <pre className="p-3.5 rounded-xl bg-slate-950 text-slate-200 font-mono text-[11px] max-h-44 overflow-y-auto whitespace-pre-wrap">
                {extractedPreviewText}
              </pre>
            )}

            {/* Bulk Apply Overrides to Selected Rows */}
            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 flex-wrap">
                {(['all', 'errors', 'warnings', 'valid'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setReviewFilter(f)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase cursor-pointer ${
                      reviewFilter === f
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {f === 'errors' ? `Mistakes (${errorCount})` : f}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-bold text-slate-500">
                  Bulk modify selected ({selectedCount}):
                </span>
                <select
                  value={batchSubject}
                  onChange={(e) => setBatchSubject(e.target.value)}
                  className="h-8 px-2 rounded-lg border border-slate-200 bg-white text-[11px]"
                >
                  <option value="">Subject...</option>
                  <option value="DBMS">DBMS</option>
                  <option value="OS">OS</option>
                  <option value="CN">CN</option>
                  <option value="OOPS">OOPS</option>
                </select>
                <input
                  type="text"
                  value={batchTopicTitle}
                  onChange={(e) => setBatchTopicTitle(e.target.value)}
                  placeholder="Move all to Topic..."
                  className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-[11px] w-40"
                />
                <select
                  value={batchDifficulty}
                  onChange={(e) => setBatchDifficulty(e.target.value)}
                  className="h-8 px-2 rounded-lg border border-slate-200 bg-white text-[11px]"
                >
                  <option value="">Difficulty...</option>
                  <option value="EASY">EASY</option>
                  <option value="MEDIUM">MEDIUM</option>
                  <option value="HARD">HARD</option>
                </select>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={handleApplyBatchOverrides}
                >
                  Apply to Selected
                </Button>
              </div>
            </div>
          </div>

          {/* Split Review Workbench: Left Staged List (5 Cols) | Right Single-Item Inspector & Mistake Fixer (7 Cols) */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            {/* Left List of Parsed Chapters */}
            <div className="xl:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
              <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <label className="inline-flex items-center gap-2 text-xs font-extrabold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={
                      stagedItems.length > 0 && stagedItems.every((it) => it.selected)
                    }
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setStagedItems((prev) =>
                        prev.map((it) => ({ ...it, selected: checked })),
                      );
                    }}
                    className="rounded accent-[#0b5c39]"
                  />
                  <span>Select All ({selectedCount}/{stagedItems.length})</span>
                </label>

                <button
                  type="button"
                  onClick={() => {
                    const id = `manual-${Date.now()}`;
                    const fresh: StagedBulkCoreItem = autoFixBulkCoreItem({
                      tempId: id,
                      selected: true,
                      subjectType: targetSubjectType,
                      subjectTitle: matchingSubjectObj?.title || targetSubjectType,
                      topicSlug: 'core-module',
                      topicTitle: subjectTopics[0]?.title || 'Core CS Module',
                      title: 'New Chapter',
                      slug: 'new-chapter',
                      difficulty: 'MEDIUM',
                      status: 'PUBLISHED',
                      readTime: '5 min',
                      xpReward: 20,
                      tags: [targetSubjectType],
                      prerequisites: [],
                      summary: '',
                      detailedExplanation: [],
                      keyPoints: [],
                      codeExamples: [],
                      comparisonTables: [],
                      interviewTip: '',
                      customFields: [],
                      contentSections: [],
                      passThreshold: 4,
                      quizQuestions: [],
                      errors: [],
                      warnings: [],
                      isDuplicateInDb: false,
                      isDuplicateInBatch: false,
                      willCreateTopic: false,
                    });
                    const next = validateBulkCoreItems([...stagedItems, fresh], subjects);
                    setStagedItems(next);
                    setActiveEditTempId(id);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:underline cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Blank Item</span>
                </button>
              </div>

              <div className="divide-y divide-slate-100 max-h-[72vh] overflow-y-auto">
                {filteredList.map((item) => {
                  const isEditing = activeStagedItem?.tempId === item.tempId;
                  const hasErr = item.errors.length > 0;
                  return (
                    <div
                      key={item.tempId}
                      onClick={() => setActiveEditTempId(item.tempId)}
                      className={`p-3.5 transition-all cursor-pointer space-y-2 ${
                        isEditing
                          ? 'bg-emerald-50/70 border-l-4 border-l-[#0b5c39]'
                          : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <input
                            type="checkbox"
                            checked={item.selected}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) =>
                              updateStagedItem(item.tempId, { selected: e.target.checked })
                            }
                            className="mt-1 rounded accent-[#0b5c39]"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="px-1.5 py-0.2 rounded bg-slate-900 text-white text-[10px] font-extrabold">
                                {item.subjectType}
                              </span>
                              <span className="text-[11px] font-semibold text-slate-500 truncate max-w-[180px]">
                                {item.topicTitle}
                              </span>
                              <span className="px-1.5 py-0.2 rounded bg-slate-100 text-slate-700 text-[10px] font-bold">
                                {item.difficulty}
                              </span>
                            </div>
                            <div className="text-xs font-extrabold text-slate-900 mt-1 leading-snug">
                              {item.title || '(Missing Title)'}
                            </div>
                          </div>
                        </div>

                        {hasErr ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] font-extrabold shrink-0">
                            <XCircle className="w-3 h-3" />
                            {item.errors.length} Mistake(s)
                          </span>
                        ) : item.warnings.length > 0 ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-extrabold shrink-0">
                            <AlertTriangle className="w-3 h-3" />
                            {item.warnings.length} Note(s)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold shrink-0">
                            <CheckCircle2 className="w-3 h-3" />
                            Valid
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2 pl-6 pt-1">
                        <span className="text-[10px] text-slate-500">
                          {item.detailedExplanation.length} paras • {item.codeExamples.length} code •{' '}
                          {item.quizQuestions.length} MCQs
                        </span>

                        <div
                          className="flex items-center gap-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {hasErr && (
                            <button
                              type="button"
                              onClick={() => handleAutoFixSingle(item.tempId)}
                              className="px-2 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 text-[10px] font-extrabold cursor-pointer"
                            >
                              Auto-Fix
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setFullStudioItem(item)}
                            className="px-2 py-1 rounded-lg bg-white border border-slate-200 hover:border-emerald-400 text-slate-700 text-[10px] font-bold cursor-pointer"
                            title="Open in Full Studio with Live Student Preview"
                          >
                            Full Studio
                          </button>
                          <button
                            type="button"
                            disabled={importing}
                            onClick={() => handleImportSingleStagedRow(item)}
                            className="px-2 py-1 rounded-lg bg-[#0b5c39] hover:bg-[#08482c] text-white text-[10px] font-bold cursor-pointer"
                            title="Import only this single chapter right now"
                          >
                            Import 1
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setStagedItems((prev) =>
                                prev.filter((x) => x.tempId !== item.tempId),
                              )
                            }
                            className="p-1 text-rose-500 hover:bg-rose-50 rounded cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right Single Selected Item Inspector & Editor */}
            <div className="xl:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-2xs p-5 space-y-4">
              {!activeStagedItem ? (
                <div className="p-12 text-center text-xs text-slate-400">
                  Select a chapter on the left to review and modify its content.
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div>
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700">
                        Single Content Review &amp; Editor
                      </span>
                      <h3 className="text-sm font-black text-slate-900">
                        {activeStagedItem.title || 'Untitled Chapter'}
                      </h3>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        icon={Wand2}
                        onClick={() => handleAutoFixSingle(activeStagedItem.tempId)}
                      >
                        Auto-Fix This Item
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        icon={Edit3}
                        onClick={() => setFullStudioItem(activeStagedItem)}
                      >
                        Open Full Structure Studio
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        icon={CheckCircle2}
                        loading={importing}
                        onClick={() => handleImportSingleStagedRow(activeStagedItem)}
                      >
                        Import Only This Chapter
                      </Button>
                    </div>
                  </div>

                  {/* Mistakes & Warnings Callout Box */}
                  {(activeStagedItem.errors.length > 0 ||
                    activeStagedItem.warnings.length > 0) && (
                    <div className="space-y-2">
                      {activeStagedItem.errors.length > 0 && (
                        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 space-y-1">
                          <div className="font-extrabold flex items-center gap-1.5">
                            <XCircle className="w-4 h-4 text-rose-600" />
                            <span>Mistakes Detected (Fix below or click Auto-Fix):</span>
                          </div>
                          <ul className="list-disc list-inside space-y-0.5 text-[11px]">
                            {activeStagedItem.errors.map((err, idx) => (
                              <li key={idx}>{err}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {activeStagedItem.warnings.length > 0 && (
                        <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-200 text-xs text-amber-900 space-y-1">
                          <div className="font-extrabold flex items-center gap-1.5">
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                            <span>Review Notes:</span>
                          </div>
                          <ul className="list-disc list-inside space-y-0.5 text-[11px]">
                            {activeStagedItem.warnings.map((w, idx) => (
                              <li key={idx}>{w}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Inline Editable Fields */}
                  <div className="space-y-3.5 max-h-[60vh] overflow-y-auto pr-1">
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                      <div className="sm:col-span-3">
                        <FormField label="Core Subject" required>
                          <select
                            value={activeStagedItem.subjectType}
                            onChange={(e) =>
                              updateStagedItem(activeStagedItem.tempId, {
                                subjectType: e.target.value as CoreSubjectPillar,
                                topicId: undefined,
                              })
                            }
                            className="w-full h-9 px-2.5 rounded-xl border border-slate-200 text-xs font-bold bg-white"
                          >
                            <option value="DBMS">DBMS</option>
                            <option value="OS">OS</option>
                            <option value="CN">CN</option>
                            <option value="OOPS">OOPS</option>
                          </select>
                        </FormField>
                      </div>

                      <div className="sm:col-span-6">
                        <FormField label="Target Syllabus Topic Title" required>
                          <Input
                            value={activeStagedItem.topicTitle}
                            onChange={(e) =>
                              updateStagedItem(activeStagedItem.tempId, {
                                topicTitle: e.target.value,
                              })
                            }
                          />
                        </FormField>
                      </div>

                      <div className="sm:col-span-3">
                        <FormField label="Difficulty">
                          <select
                            value={
                              ['EASY', 'MEDIUM', 'HARD'].includes(activeStagedItem.difficulty)
                                ? activeStagedItem.difficulty
                                : 'MEDIUM'
                            }
                            onChange={(e) =>
                              updateStagedItem(activeStagedItem.tempId, {
                                difficulty: e.target.value as any,
                              })
                            }
                            className="w-full h-9 px-2.5 rounded-xl border border-slate-200 text-xs font-bold bg-white"
                          >
                            <option value="EASY">EASY</option>
                            <option value="MEDIUM">MEDIUM</option>
                            <option value="HARD">HARD</option>
                          </select>
                        </FormField>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                      <div className="sm:col-span-6">
                        <FormField label="Chapter Title" required>
                          <Input
                            value={activeStagedItem.title}
                            onChange={(e) =>
                              updateStagedItem(activeStagedItem.tempId, {
                                title: e.target.value,
                              })
                            }
                          />
                        </FormField>
                      </div>
                      <div className="sm:col-span-3">
                        <FormField label="Read Time">
                          <Input
                            value={activeStagedItem.readTime}
                            onChange={(e) =>
                              updateStagedItem(activeStagedItem.tempId, {
                                readTime: e.target.value,
                              })
                            }
                          />
                        </FormField>
                      </div>
                      <div className="sm:col-span-3">
                        <FormField label="Status">
                          <select
                            value={activeStagedItem.status}
                            onChange={(e) =>
                              updateStagedItem(activeStagedItem.tempId, {
                                status: e.target.value as any,
                              })
                            }
                            className="w-full h-9 px-2.5 rounded-xl border border-slate-200 text-xs font-bold bg-white"
                          >
                            <option value="PUBLISHED">Published</option>
                            <option value="DRAFT">Draft</option>
                            <option value="ARCHIVED">Archived</option>
                          </select>
                        </FormField>
                      </div>
                    </div>

                    <FormField label="Tags (comma-separated)">
                      <Input
                        value={activeStagedItem.tags.join(', ')}
                        onChange={(e) =>
                          updateStagedItem(activeStagedItem.tempId, {
                            tags: e.target.value
                              .split(',')
                              .map((t) => t.trim())
                              .filter(Boolean),
                          })
                        }
                      />
                    </FormField>

                    <FormField label="Concept Overview Summary">
                      <Textarea
                        rows={2}
                        value={activeStagedItem.summary}
                        onChange={(e) =>
                          updateStagedItem(activeStagedItem.tempId, {
                            summary: e.target.value,
                          })
                        }
                      />
                    </FormField>

                    <FormField
                      label="Detailed Explanation Paragraphs"
                      hint="Blank line between paragraphs"
                    >
                      <Textarea
                        rows={4}
                        value={activeStagedItem.detailedExplanation.join('\n\n')}
                        onChange={(e) =>
                          updateStagedItem(activeStagedItem.tempId, {
                            detailedExplanation: e.target.value
                              .split(/\n\s*\n/)
                              .map((p) => p.trim())
                              .filter(Boolean),
                          })
                        }
                      />
                    </FormField>

                    <FormField label="Key Takeaways (One per line)">
                      <Textarea
                        rows={3}
                        value={activeStagedItem.keyPoints.join('\n')}
                        onChange={(e) =>
                          updateStagedItem(activeStagedItem.tempId, {
                            keyPoints: e.target.value
                              .split('\n')
                              .map((s) => s.trim().replace(/^[-•*]\s*/, ''))
                              .filter(Boolean),
                          })
                        }
                      />
                    </FormField>

                    {/* Code Examples Quick Editor */}
                    <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-slate-800">
                          Code / SQL Examples ({activeStagedItem.codeExamples.length})
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateStagedItem(activeStagedItem.tempId, {
                              codeExamples: [
                                ...activeStagedItem.codeExamples,
                                {
                                  id: `cb-${Date.now()}`,
                                  title: `Example: ${activeStagedItem.title}`,
                                  language:
                                    activeStagedItem.subjectType === 'DBMS' ? 'sql' : 'cpp',
                                  code: '',
                                  output: '',
                                },
                              ],
                            })
                          }
                          className="text-xs font-bold text-emerald-700 hover:underline cursor-pointer"
                        >
                          + Add Code Box
                        </button>
                      </div>

                      {activeStagedItem.codeExamples.map((cb, cbIdx) => (
                        <div key={cb.id || cbIdx} className="space-y-2 p-2.5 bg-white rounded-xl border border-slate-200">
                          <div className="flex items-center gap-2">
                            <Input
                              value={cb.title}
                              onChange={(e) => {
                                const next = activeStagedItem.codeExamples.map((c, i) =>
                                  i === cbIdx ? { ...c, title: e.target.value } : c,
                                );
                                updateStagedItem(activeStagedItem.tempId, { codeExamples: next });
                              }}
                              placeholder="Code Title"
                            />
                            <select
                              value={cb.language}
                              onChange={(e) => {
                                const next = activeStagedItem.codeExamples.map((c, i) =>
                                  i === cbIdx ? { ...c, language: e.target.value } : c,
                                );
                                updateStagedItem(activeStagedItem.tempId, { codeExamples: next });
                              }}
                              className="h-9 px-2 rounded-lg border border-slate-200 text-xs bg-white"
                            >
                              <option value="sql">SQL</option>
                              <option value="cpp">C++</option>
                              <option value="java">Java</option>
                              <option value="python">Python</option>
                              <option value="text">Diagram</option>
                            </select>
                            <button
                              type="button"
                              onClick={() =>
                                updateStagedItem(activeStagedItem.tempId, {
                                  codeExamples: activeStagedItem.codeExamples.filter(
                                    (_, i) => i !== cbIdx,
                                  ),
                                })
                              }
                              className="text-rose-500 p-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <Textarea
                            rows={3}
                            value={cb.code}
                            onChange={(e) => {
                              const next = activeStagedItem.codeExamples.map((c, i) =>
                                i === cbIdx ? { ...c, code: e.target.value } : c,
                              );
                              updateStagedItem(activeStagedItem.tempId, { codeExamples: next });
                            }}
                            className="font-mono text-xs bg-slate-950 text-emerald-200"
                          />
                        </div>
                      ))}
                    </div>

                    {/* Custom Fields Quick Editor */}
                    <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-slate-800">
                          Custom Fields ({activeStagedItem.customFields.length})
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const cf: CoreCustomField = {
                              id: `cf-${Date.now()}`,
                              key: `custom-${activeStagedItem.customFields.length + 1}`,
                              label: 'Real-World Engine Note',
                              type: 'text',
                              value: '',
                            };
                            updateStagedItem(activeStagedItem.tempId, {
                              customFields: [...activeStagedItem.customFields, cf],
                            });
                          }}
                          className="text-xs font-bold text-emerald-700 hover:underline cursor-pointer"
                        >
                          + Add New Field
                        </button>
                      </div>

                      {activeStagedItem.customFields.map((cf, cfIdx) => (
                        <div key={cf.id} className="grid grid-cols-12 gap-2 items-center">
                          <div className="col-span-4">
                            <Input
                              value={cf.label}
                              onChange={(e) => {
                                const next = activeStagedItem.customFields.map((item, i) =>
                                  i === cfIdx
                                    ? {
                                        ...item,
                                        label: e.target.value,
                                        key: slugifyCoreText(e.target.value),
                                      }
                                    : item,
                                );
                                updateStagedItem(activeStagedItem.tempId, { customFields: next });
                              }}
                              placeholder="Field Name"
                            />
                          </div>
                          <div className="col-span-7">
                            <Input
                              value={cf.value}
                              onChange={(e) => {
                                const next = activeStagedItem.customFields.map((item, i) =>
                                  i === cfIdx ? { ...item, value: e.target.value } : item,
                                );
                                updateStagedItem(activeStagedItem.tempId, { customFields: next });
                              }}
                              placeholder="Field Value"
                            />
                          </div>
                          <div className="col-span-1 text-right">
                            <button
                              type="button"
                              onClick={() =>
                                updateStagedItem(activeStagedItem.tempId, {
                                  customFields: activeStagedItem.customFields.filter(
                                    (_, i) => i !== cfIdx,
                                  ),
                                })
                              }
                              className="text-rose-500 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    <FormField label="Interviewer Pro-Tip">
                      <Input
                        value={activeStagedItem.interviewTip}
                        onChange={(e) =>
                          updateStagedItem(activeStagedItem.tempId, {
                            interviewTip: e.target.value,
                          })
                        }
                      />
                    </FormField>

                    {/* Quiz Questions Quick Editor */}
                    <div className="p-3.5 rounded-2xl bg-emerald-50/50 border border-emerald-200 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-emerald-950">
                          Mastery Quiz ({activeStagedItem.quizQuestions.length} MCQs • Pass:{' '}
                          {activeStagedItem.passThreshold})
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateStagedItem(activeStagedItem.tempId, {
                              quizQuestions: [
                                ...activeStagedItem.quizQuestions,
                                {
                                  id: `mcq-${Date.now()}`,
                                  question: '',
                                  options: ['', '', '', ''],
                                  correctIndex: 0,
                                  explanation: '',
                                },
                              ],
                            })
                          }
                          className="text-xs font-bold text-emerald-800 hover:underline cursor-pointer"
                        >
                          + Add MCQ
                        </button>
                      </div>

                      {activeStagedItem.quizQuestions.map((mq, qIdx) => (
                        <div key={mq.id || qIdx} className="p-3 bg-white rounded-xl border border-slate-200 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-extrabold text-slate-700">
                              Q{qIdx + 1}
                            </span>
                            {activeStagedItem.quizQuestions.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateStagedItem(activeStagedItem.tempId, {
                                    quizQuestions: activeStagedItem.quizQuestions.filter(
                                      (_, i) => i !== qIdx,
                                    ),
                                  })
                                }
                                className="text-[11px] text-rose-600 hover:underline cursor-pointer"
                              >
                                Delete
                              </button>
                            )}
                          </div>
                          <Input
                            value={mq.question}
                            onChange={(e) => {
                              const nextQ = activeStagedItem.quizQuestions.map((m, i) =>
                                i === qIdx ? { ...m, question: e.target.value } : m,
                              );
                              updateStagedItem(activeStagedItem.tempId, { quizQuestions: nextQ });
                            }}
                            placeholder="Question prompt..."
                          />
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                            {[0, 1, 2, 3].map((oIdx) => {
                              const isRight = mq.correctIndex === oIdx;
                              return (
                                <div
                                  key={oIdx}
                                  className={`flex items-center gap-1.5 p-1 rounded-lg border ${
                                    isRight
                                      ? 'border-emerald-500 bg-emerald-50'
                                      : 'border-slate-200'
                                  }`}
                                >
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const nextQ = activeStagedItem.quizQuestions.map((m, i) =>
                                        i === qIdx ? { ...m, correctIndex: oIdx } : m,
                                      );
                                      updateStagedItem(activeStagedItem.tempId, {
                                        quizQuestions: nextQ,
                                      });
                                    }}
                                    className={`w-5 h-5 rounded text-[10px] font-extrabold shrink-0 cursor-pointer ${
                                      isRight
                                        ? 'bg-[#0b5c39] text-white'
                                        : 'bg-slate-100 text-slate-600'
                                    }`}
                                  >
                                    {String.fromCharCode(65 + oIdx)}
                                  </button>
                                  <input
                                    type="text"
                                    value={mq.options[oIdx] || ''}
                                    onChange={(e) => {
                                      const nextQ = activeStagedItem.quizQuestions.map((m, i) => {
                                        if (i !== qIdx) return m;
                                        const opts = [...(m.options || ['', '', '', ''])];
                                        opts[oIdx] = e.target.value;
                                        return { ...m, options: opts };
                                      });
                                      updateStagedItem(activeStagedItem.tempId, {
                                        quizQuestions: nextQ,
                                      });
                                    }}
                                    placeholder={`Option ${String.fromCharCode(65 + oIdx)}`}
                                    className="w-full text-xs bg-transparent focus:outline-none"
                                  />
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
