'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  UserPlus,
  Edit3,
  Trash2,
  CheckCircle2,
  ShieldAlert,
  GraduationCap,
  Download,
  BarChart3,
  TrendingUp,
  ClipboardCheck,
} from 'lucide-react';
import {
  adminApi,
  downloadCsv,
  type AdminUser,
  type AdminBatchItem,
  type TopicItem,
  type StudentAnalyticsResponse,
  type AdminWideStudentAnalyticsResponse,
} from '@/lib/api';
import {
  PageHeader,
  StatCard,
  FilterBar,
  DataTable,
  ConfirmModal,
  Button,
  Select,
  StatusBadge,
  type ColumnDef,
} from '@/components/ui/primitives';
import { CharacterAvatar } from '@/components/ui/brand';
import { StudentAnalyticsProfileView } from './StudentAnalyticsProfileView';
import { AdminWideAnalyticsTab } from './students/AdminWideAnalyticsTab';
import { SystemAuditTab } from './students/SystemAuditTab';
import { UserFormModal, emptyUserForm, type UserFormState } from './students/UserFormModal';

export function StudentsPanel({
  onNotify,
}: {
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}) {
  const [panelView, setPanelView] = useState<'directory' | 'analytics' | 'audit'>('directory');

  // Directory State
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  // Directory Filters
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [activeFilter, setActiveFilter] = useState('');

  // Admin-Wide Analytics State & Filters
  const [wideData, setWideData] = useState<AdminWideStudentAnalyticsResponse | null>(null);
  const [loadingWide, setLoadingWide] = useState(false);
  const [batchesList, setBatchesList] = useState<AdminBatchItem[]>([]);
  const [topicsList, setTopicsList] = useState<TopicItem[]>([]);
  const [wideSearch, setWideSearch] = useState('');
  const [wideBatchId, setWideBatchId] = useState('');
  const [wideTopicSlug, setWideTopicSlug] = useState('');
  const [wideDifficulty, setWideDifficulty] = useState('');
  const [wideActivityStatus, setWideActivityStatus] = useState('');
  const [wideSortBy, setWideSortBy] = useState('solved');
  const [widePage, setWidePage] = useState(1);

  // System Audit Report State
  const [auditReport, setAuditReport] = useState<any | null>(null);
  const [loadingAudit, setLoadingAudit] = useState(false);

  // Create / Edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<UserFormState>(() => emptyUserForm());
  const [saving, setSaving] = useState(false);

  // Full-Page Student 360° Analytics View State
  const [inspectDetail, setInspectDetail] = useState<any | null>(null);
  const [studentAnalytics, setStudentAnalytics] = useState<StudentAnalyticsResponse | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<AdminUser | null>(null);

  const loadUsers = useCallback(async () => {
    try {
      setLoading(true);
      const res = await adminApi.listUsers({
        page,
        limit: 15,
        search: search || undefined,
        role: roleFilter || undefined,
        isActive: activeFilter || undefined,
      });
      setUsers(res.data || []);
      setTotal(res.pagination?.total || 0);
      setTotalPages(res.pagination?.totalPages || 1);
    } catch (err: any) {
      onNotify(err.message || 'Failed to load students & users', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, search, roleFilter, activeFilter, onNotify]);

  const loadWideAnalytics = useCallback(async () => {
    try {
      setLoadingWide(true);
      const [res, bList, tList] = await Promise.all([
        adminApi.getAdminWideStudentsAnalytics({
          search: wideSearch || undefined,
          batchId: wideBatchId || undefined,
          topicSlug: wideTopicSlug || undefined,
          difficulty: wideDifficulty || undefined,
          activityStatus: wideActivityStatus || undefined,
          sortBy: wideSortBy,
          sortOrder: 'desc',
          page: widePage,
          limit: 25,
        }),
        adminApi.listBatches().catch(() => []),
        adminApi.listTopics().catch(() => []),
      ]);
      setWideData(res);
      setBatchesList(bList);
      setTopicsList(tList);
    } catch (err: any) {
      onNotify(err.message || 'Failed to load admin-wide student analytics', 'error');
    } finally {
      setLoadingWide(false);
    }
  }, [
    wideSearch,
    wideBatchId,
    wideTopicSlug,
    wideDifficulty,
    wideActivityStatus,
    wideSortBy,
    widePage,
    onNotify,
  ]);

  const loadAuditReport = useCallback(async () => {
    try {
      setLoadingAudit(true);
      const res = await adminApi.getSystemAuditReport();
      setAuditReport(res);
    } catch (err: any) {
      onNotify(err.message || 'Failed to load audit report', 'error');
    } finally {
      setLoadingAudit(false);
    }
  }, [onNotify]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  useEffect(() => {
    if (panelView === 'analytics') void loadWideAnalytics();
    else if (panelView === 'audit') void loadAuditReport();
  }, [panelView, loadWideAnalytics, loadAuditReport]);

  const openCreateModal = () => {
    setForm(emptyUserForm());
    setModalOpen(true);
  };

  const openEditModal = (u: AdminUser) => {
    setForm({
      id: u.id,
      name: u.name || '',
      email: u.email,
      username: u.username || '',
      password: '',
      role: u.role,
      isActive: u.isActive,
      college: u.profile?.college || '',
      gradYear: u.profile?.gradYear ? String(u.profile.gradYear) : '',
    });
    setModalOpen(true);
  };

  const openInspectorById = async (studentId: string, displayStub?: Partial<AdminUser>) => {
    try {
      setLoadingDetail(true);
      setInspectDetail({
        id: studentId,
        name: displayStub?.name || '',
        email: displayStub?.email || '',
        testAttempts: [],
        submissions: [],
      });
      setStudentAnalytics(null);
      const [detail, analytics] = await Promise.all([
        adminApi.getUser(studentId).catch(() => displayStub || { id: studentId }),
        adminApi.getStudentAnalytics(studentId),
      ]);
      setInspectDetail(detail);
      setStudentAnalytics(analytics);
    } catch (err: any) {
      onNotify(err.message || 'Failed to load student 360° analytics', 'error');
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleReassignAttempt = async (testId: string, attemptId: string) => {
    try {
      const res = await adminApi.reassignTestAttempt(testId, attemptId);
      onNotify(res.message || 'Assessment unlocked for student');
      if (inspectDetail?.id) {
        await openInspectorById(inspectDetail.id, inspectDetail);
      }
    } catch (err: any) {
      onNotify(err.message || 'Failed to reassign attempt', 'error');
    }
  };

  const handleExportStudentsCsv = () => {
    if (panelView === 'analytics' && wideData) {
      downloadCsv(
        'numu-student-tracking-analytics.csv',
        wideData.items.map((r) => ({
          studentId: r.studentId,
          name: r.name,
          email: r.email,
          username: r.username || '',
          college: r.college || '',
          batches: r.batches.map((b) => b.name).join('; '),
          questionsAttempted: r.questionsAttempted,
          questionsSolved: r.questionsSolved,
          questionsUnsolved: r.questionsUnsolved,
          totalSubmissions: r.totalSubmissions,
          accuracyPercent: r.accuracy,
          solveRatePercent: r.solveRate,
          topicsCompleted: r.topicsCompleted,
          topicsInProgress: r.topicsInProgress,
          testsAssigned: r.testsAssigned,
          testsAttended: r.testsAttended,
          testsCompleted: r.testsCompleted,
          testsMissed: r.testsMissed,
          testsIncomplete: r.testsIncomplete,
          avgTestScorePercent: r.avgTestScore ?? '',
          currentStreakDays: r.currentStreak,
          longestStreakDays: r.longestStreak,
          totalActiveDays: r.totalActiveDays,
          activityStatus: r.activityStatus,
          lastActiveAt: r.lastActiveAt || '',
        })),
      );
      return;
    }

    downloadCsv(
      'numu-students-directory.csv',
      users.map((u) => ({
        id: u.id,
        name: u.name || '',
        email: u.email,
        username: u.username || '',
        role: u.role,
        status: u.isActive ? 'ACTIVE' : 'SUSPENDED',
        college: u.profile?.college || '',
        gradYear: u.profile?.gradYear ?? '',
        batches: (u.batches || []).map((b) => b.name).join('; '),
        submissionsCount: u.submissionsCount ?? 0,
        testAttemptsCount: u.testAttemptsCount ?? 0,
      })),
    );
  };

  const handleSaveUser = async () => {
    if (!form.email.trim()) {
      onNotify('Email address is required', 'error');
      return;
    }

    const payload: Record<string, unknown> = {
      email: form.email.trim(),
      name: form.name.trim() || undefined,
      username: form.username.trim() || undefined,
      role: form.role,
      isActive: form.isActive,
      college: form.college.trim() || undefined,
      ...(form.gradYear && { gradYear: Number(form.gradYear) }),
      ...(form.password.trim() && { password: form.password.trim() }),
    };

    try {
      setSaving(true);
      if (form.id) {
        await adminApi.updateUser(form.id, payload);
        onNotify(`User "${form.name || form.email}" updated`);
      } else {
        await adminApi.createUser(payload);
        onNotify(`Account "${form.email}" created`);
      }
      setModalOpen(false);
      await loadUsers();
    } catch (err: any) {
      onNotify(err.message || 'Failed to save user', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickToggleActive = async (u: AdminUser) => {
    try {
      await adminApi.updateUser(u.id, { isActive: !u.isActive });
      onNotify(`${u.name || u.email} ${!u.isActive ? 'activated' : 'suspended'}`);
      await loadUsers();
    } catch (err: any) {
      onNotify(err.message || 'Failed to update status', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setSaving(true);
      await adminApi.deleteUser(deleteTarget.id);
      onNotify(`User "${deleteTarget.email}" deactivated/deleted`);
      setDeleteTarget(null);
      await loadUsers();
    } catch (err: any) {
      onNotify(err.message || 'Failed to delete user', 'error');
    } finally {
      setSaving(false);
    }
  };

  const columns: ColumnDef<AdminUser>[] = [
    {
      key: 'student',
      header: 'Student / User',
      render: (row) => (
        <div className="flex items-center gap-3">
          <CharacterAvatar seed={row.name || row.email} size={34} />
          <div className="min-w-0">
            <div className="font-extrabold text-slate-900 truncate">
              {row.name || 'Unnamed User'}
            </div>
            <div className="text-[11px] text-slate-500 truncate">
              {row.email} {row.username ? `• @${row.username}` : ''}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'college',
      header: 'College & Batches',
      render: (row) => (
        <div className="text-slate-700 space-y-1">
          <div>
            <span className="font-medium">{row.profile?.college || '—'}</span>
            {row.profile?.gradYear && (
              <span className="text-[11px] text-slate-400 ml-1">({row.profile.gradYear})</span>
            )}
          </div>
          {row.batches && row.batches.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {row.batches.map((b) => (
                <span
                  key={b.id}
                  className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-semibold"
                >
                  {b.name}
                </span>
              ))}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      render: (row) => <StatusBadge value={row.role} />,
    },
    {
      key: 'activity',
      header: 'Activity',
      render: (row) => (
        <div className="text-slate-600">
          <span className="font-semibold text-slate-800">{row.submissionsCount ?? 0}</span> Submissions •{' '}
          <span className="font-semibold text-slate-800">{row.testAttemptsCount ?? 0}</span> Tests
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Account Status',
      render: (row) => (
        <button
          type="button"
          onClick={() => handleQuickToggleActive(row)}
          title="Click to toggle Active / Suspended"
          className="cursor-pointer"
        >
          <StatusBadge
            value={row.isActive ? 'ACTIVE' : 'SUSPENDED'}
            label={row.isActive ? 'Active' : 'Suspended'}
          />
        </button>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      render: (row) => (
        <div className="inline-flex items-center gap-1.5">
          <Button
            variant="secondary"
            size="sm"
            icon={BarChart3}
            onClick={() => openInspectorById(row.id, row)}
          >
            360° Analytics
          </Button>
          <Button variant="secondary" size="sm" icon={Edit3} onClick={() => openEditModal(row)}>
            Edit
          </Button>
          <Button
            variant="ghost"
            size="sm"
            icon={Trash2}
            onClick={() => setDeleteTarget(row)}
            className="text-rose-600 hover:bg-rose-50"
          />
        </div>
      ),
    },
  ];

  if (inspectDetail) {
    return (
      <StudentAnalyticsProfileView
        onBack={() => {
          setInspectDetail(null);
          setStudentAnalytics(null);
        }}
        onRefresh={() => {
          if (inspectDetail?.id) void openInspectorById(inspectDetail.id, inspectDetail);
        }}
        loading={loadingDetail}
        inspectDetail={inspectDetail}
        analytics={studentAnalytics}
        onReassignAttempt={handleReassignAttempt}
      />
    );
  }

  const studentCount = users.filter((u) => u.role === 'STUDENT').length;
  const activeCount = users.filter((u) => u.isActive).length;
  const staffCount = users.filter((u) => u.role !== 'STUDENT').length;

  return (
    <div className="space-y-5">
      <PageHeader
        badge="Student Tracking, Activity & Performance Analytics"
        icon={GraduationCap}
        title="Students, Activity Tracking & 360° Mastery Analytics"
        subtitle="Inspect every student's solved/attempted questions, topic completion across all tracks, test attendance & missed assessments, daily streaks, and cohort leaderboards"
        actions={
          <>
            <Button variant="secondary" icon={Download} onClick={handleExportStudentsCsv}>
              Export CSV
            </Button>
            <Button icon={UserPlus} onClick={openCreateModal}>
              Add Student / User
            </Button>
          </>
        }
      />

      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center gap-2 bg-white p-1.5 rounded-2xl border border-slate-200/90 shadow-2xs">
        {[
          { id: 'directory', label: '1. Student Directory & Account Management', icon: GraduationCap },
          { id: 'analytics', label: '2. Admin-Wide Student Tracking, Leaderboards & Alerts', icon: BarChart3 },
          { id: 'audit', label: '3. Tracking Architecture & Data Integrity Audit', icon: ClipboardCheck },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = panelView === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setPanelView(tab.id as any)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                active ? 'bg-[#0b5c39] text-white shadow-2xs' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {panelView === 'directory' && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Total Directory Users"
              value={total || users.length}
              sublabel="Registered platform accounts"
              icon={GraduationCap}
              tone="emerald"
            />
            <StatCard
              label="Enrolled Students"
              value={studentCount}
              sublabel="Active learners in cohorts"
              icon={TrendingUp}
              tone="blue"
            />
            <StatCard
              label="Active Accounts"
              value={activeCount}
              sublabel="Verified & enabled"
              icon={CheckCircle2}
              tone="purple"
            />
            <StatCard
              label="Trainers & Staff"
              value={staffCount}
              sublabel="Authorized console operators"
              icon={ShieldAlert}
              tone="amber"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: '', label: 'All Accounts' },
              { id: 'STUDENT', label: 'Students' },
              { id: 'TRAINER', label: 'Trainers' },
              { id: 'COLLEGE_ADMIN', label: 'College Admins' },
              { id: 'PLATFORM_ADMIN', label: 'Platform Admins' },
            ].map((pill) => (
              <button
                key={pill.id || 'all'}
                type="button"
                onClick={() => {
                  setRoleFilter(pill.id);
                  setPage(1);
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  roleFilter === pill.id
                    ? 'bg-[#0b5c39] text-white border-[#0b5c39] shadow-2xs'
                    : 'bg-white text-slate-600 border-slate-200/90 hover:bg-slate-50'
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>

          <FilterBar
            search={search}
            onSearchChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            searchPlaceholder="Search by name, email, @username, or college..."
            onRefresh={loadUsers}
          >
            <Select
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                setPage(1);
              }}
              className="w-40"
            >
              <option value="">All Roles</option>
              <option value="STUDENT">Student</option>
              <option value="TRAINER">Trainer</option>
              <option value="COLLEGE_ADMIN">College Admin</option>
              <option value="PLATFORM_ADMIN">Platform Admin</option>
            </Select>

            <Select
              value={activeFilter}
              onChange={(e) => {
                setActiveFilter(e.target.value);
                setPage(1);
              }}
              className="w-36"
            >
              <option value="">All Statuses</option>
              <option value="true">Active</option>
              <option value="false">Suspended</option>
            </Select>
          </FilterBar>

          <DataTable
            columns={columns}
            rows={users}
            rowKey={(r) => r.id}
            loading={loading}
            emptyMessage="No users found matching your filters."
            page={page}
            totalPages={totalPages}
            total={total}
            onPageChange={setPage}
          />
        </>
      )}

      {panelView === 'analytics' && (
        <AdminWideAnalyticsTab
          wideData={wideData}
          loadingWide={loadingWide}
          batchesList={batchesList}
          topicsList={topicsList}
          wideSearch={wideSearch}
          setWideSearch={setWideSearch}
          wideBatchId={wideBatchId}
          setWideBatchId={setWideBatchId}
          wideTopicSlug={wideTopicSlug}
          setWideTopicSlug={setWideTopicSlug}
          wideDifficulty={wideDifficulty}
          setWideDifficulty={setWideDifficulty}
          wideActivityStatus={wideActivityStatus}
          setWideActivityStatus={setWideActivityStatus}
          wideSortBy={wideSortBy}
          setWideSortBy={setWideSortBy}
          setWidePage={setWidePage}
          onRefresh={loadWideAnalytics}
          onInspectStudent={openInspectorById}
        />
      )}

      {panelView === 'audit' && (
        <SystemAuditTab
          auditReport={auditReport}
          loadingAudit={loadingAudit}
          onRefresh={loadAuditReport}
        />
      )}

      <UserFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        form={form}
        setForm={setForm}
        saving={saving}
        onSave={handleSaveUser}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={saving}
        title="Delete or Deactivate User Account"
        description={`Are you sure you want to remove "${
          deleteTarget?.name || deleteTarget?.email
        }"? Users with historical submissions or test attempts are automatically soft-deactivated so zero historical records are ever lost.`}
        confirmLabel="Confirm Remove"
      />
    </div>
  );
}
