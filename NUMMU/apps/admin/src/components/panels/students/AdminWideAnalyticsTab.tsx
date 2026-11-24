'use client';

import React from 'react';
import {
  BarChart3,
  TrendingUp,
  Flame,
  Trophy,
  BookOpen,
  Activity,
} from 'lucide-react';
import type {
  AdminBatchItem,
  AdminUser,
  AdminWideStudentAnalyticsResponse,
  TopicItem,
} from '@/lib/api';
import {
  FilterBar,
  DataTable,
  Button,
  Select,
} from '@/components/ui/primitives';
import { CharacterAvatar } from '@/components/ui/brand';

interface AdminWideAnalyticsTabProps {
  wideData: AdminWideStudentAnalyticsResponse | null;
  loadingWide: boolean;
  batchesList: AdminBatchItem[];
  topicsList: TopicItem[];
  wideSearch: string;
  setWideSearch: (val: string) => void;
  wideBatchId: string;
  setWideBatchId: (val: string) => void;
  wideTopicSlug: string;
  setWideTopicSlug: (val: string) => void;
  wideDifficulty: string;
  setWideDifficulty: (val: string) => void;
  wideActivityStatus: string;
  setWideActivityStatus: (val: string) => void;
  wideSortBy: string;
  setWideSortBy: (val: string) => void;
  setWidePage: (page: number) => void;
  onRefresh: () => void;
  onInspectStudent: (studentId: string, stub?: Partial<AdminUser>) => void;
}

export function AdminWideAnalyticsTab({
  wideData,
  loadingWide,
  batchesList,
  topicsList,
  wideSearch,
  setWideSearch,
  wideBatchId,
  setWideBatchId,
  wideTopicSlug,
  setWideTopicSlug,
  wideDifficulty,
  setWideDifficulty,
  wideActivityStatus,
  setWideActivityStatus,
  wideSortBy,
  setWideSortBy,
  setWidePage,
  onRefresh,
  onInspectStudent,
}: AdminWideAnalyticsTabProps) {
  const leaderboards = [
    {
      title: 'Most Solved Questions',
      icon: Trophy,
      tone: 'text-emerald-700',
      items: wideData?.leaderboards.mostSolvedStudents || [],
      metric: (s: any) => `${s.questionsSolved} solved (${s.accuracy}% AC)`,
    },
    {
      title: 'Longest Learning Streaks',
      icon: Flame,
      tone: 'text-orange-600',
      items: wideData?.leaderboards.longestStreakStudents || [],
      metric: (s: any) => `${s.longestStreak}d best (${s.currentStreak}d now)`,
    },
    {
      title: 'Most Active Students',
      icon: Activity,
      tone: 'text-blue-700',
      items: wideData?.leaderboards.mostActiveStudents || [],
      metric: (s: any) => `${s.totalActiveDays} active days`,
    },
    {
      title: 'Highest Accuracy (>=2 tries)',
      icon: TrendingUp,
      tone: 'text-purple-700',
      items: wideData?.leaderboards.highestAccuracyStudents || [],
      metric: (s: any) => `${s.accuracy}% (${s.acceptedSubmissions}/${s.totalSubmissions})`,
    },
  ];

  return (
    <div className="space-y-5">
      {/* Summary KPI Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs">
          <div className="text-[10px] font-extrabold uppercase text-slate-400">
            Tracked Students
          </div>
          <div className="text-xl font-black text-slate-900 mt-0.5">
            {wideData?.summary.totalStudents ?? 0}
          </div>
          <div className="text-[10px] text-emerald-700 font-semibold mt-0.5">
            {wideData?.summary.activeStudentsLast7Days ?? 0} active in last 7d
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs">
          <div className="text-[10px] font-extrabold uppercase text-amber-600">
            Inactive &gt; 7 Days
          </div>
          <div className="text-xl font-black text-amber-900 mt-0.5">
            {wideData?.summary.inactiveStudentsOver7Days ?? 0}
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5">
            {wideData?.summary.neverActiveStudents ?? 0} never active
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs">
          <div className="text-[10px] font-extrabold uppercase text-rose-600">
            Missing Assessments
          </div>
          <div className="text-xl font-black text-rose-900 mt-0.5">
            {wideData?.summary.studentsWithMissedTests ?? 0}
          </div>
          <div className="text-[10px] text-rose-700 mt-0.5">Students with &ge;1 missed test</div>
        </div>

        <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs">
          <div className="text-[10px] font-extrabold uppercase text-purple-600">
            Incomplete Tests
          </div>
          <div className="text-xl font-black text-purple-900 mt-0.5">
            {wideData?.summary.studentsWithIncompleteTests ?? 0}
          </div>
          <div className="text-[10px] text-purple-700 mt-0.5">Started but timed out</div>
        </div>

        <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs">
          <div className="text-[10px] font-extrabold uppercase text-rose-600">
            Declining Trajectory
          </div>
          <div className="text-xl font-black text-rose-900 mt-0.5">
            {wideData?.summary.studentsWithDecliningPerformance ?? 0}
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5">Assessment drop &ge;5%</div>
        </div>

        <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs">
          <div className="text-[10px] font-extrabold uppercase text-emerald-700">
            Topics Tracked
          </div>
          <div className="text-xl font-black text-emerald-950 mt-0.5">
            {wideData?.topicWiseBatchCompletion.length ?? 0}
          </div>
          <div className="text-[10px] text-emerald-700 mt-0.5">Live topic completion matrix</div>
        </div>
      </div>

      {/* Multi-Dimensional Filter Bar */}
      <FilterBar
        search={wideSearch}
        onSearchChange={(val) => {
          setWideSearch(val);
          setWidePage(1);
        }}
        searchPlaceholder="Filter students by name, email, @username, or college..."
        onRefresh={onRefresh}
      >
        <Select
          value={wideBatchId}
          onChange={(e) => {
            setWideBatchId(e.target.value);
            setWidePage(1);
          }}
          className="w-44"
        >
          <option value="">All Batches / Cohorts</option>
          {batchesList.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </Select>

        <Select
          value={wideTopicSlug}
          onChange={(e) => {
            setWideTopicSlug(e.target.value);
            setWidePage(1);
          }}
          className="w-44"
        >
          <option value="">All DSA Topics</option>
          {topicsList.map((t) => (
            <option key={t.id} value={t.slug}>
              {t.name}
            </option>
          ))}
        </Select>

        <Select
          value={wideDifficulty}
          onChange={(e) => {
            setWideDifficulty(e.target.value);
            setWidePage(1);
          }}
          className="w-36"
        >
          <option value="">All Difficulties</option>
          <option value="EASY">Easy</option>
          <option value="MEDIUM">Medium</option>
          <option value="HARD">Hard</option>
        </Select>

        <Select
          value={wideActivityStatus}
          onChange={(e) => {
            setWideActivityStatus(e.target.value);
            setWidePage(1);
          }}
          className="w-44"
        >
          <option value="">All Activity Statuses</option>
          <option value="ACTIVE">Active (Last 7 Days)</option>
          <option value="INACTIVE_7D">Inactive &gt; 7 Days</option>
          <option value="NEVER_ACTIVE">Never Active</option>
          <option value="MISSED_TESTS">Missing Assessments</option>
          <option value="INCOMPLETE_TESTS">Incomplete Tests</option>
          <option value="DECLINING">Declining Performance</option>
        </Select>

        <Select
          value={wideSortBy}
          onChange={(e) => {
            setWideSortBy(e.target.value);
            setWidePage(1);
          }}
          className="w-44"
        >
          <option value="solved">Sort: Most Solved</option>
          <option value="streak">Sort: Current Streak</option>
          <option value="longestStreak">Sort: Longest Streak</option>
          <option value="accuracy">Sort: Highest Accuracy</option>
          <option value="activeDays">Sort: Most Active Days</option>
          <option value="topicsCompleted">Sort: Topics Completed</option>
          <option value="testsAttended">Sort: Tests Attended</option>
          <option value="testsMissed">Sort: Most Tests Missed</option>
        </Select>
      </FilterBar>

      {/* 4 Cohort Leaderboards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {leaderboards.map((board) => {
          const Icon = board.icon;
          return (
            <div
              key={board.title}
              className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs space-y-2.5"
            >
              <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-700">
                <Icon className={`w-4 h-4 ${board.tone}`} />
                <span>{board.title}</span>
              </div>
              {board.items.length === 0 ? (
                <div className="py-4 text-center text-xs text-slate-400">
                  No qualifying student data yet
                </div>
              ) : (
                <div className="space-y-1.5">
                  {board.items.slice(0, 5).map((s: any, idx: number) => (
                    <div
                      key={s.studentId}
                      onClick={() =>
                        onInspectStudent(s.studentId, {
                          id: s.studentId,
                          name: s.name,
                          email: s.email,
                        })
                      }
                      className="p-2 rounded-xl bg-slate-50 hover:bg-emerald-50/70 border border-slate-200/70 flex items-center justify-between text-xs cursor-pointer transition-colors"
                    >
                      <div className="min-w-0 pr-2">
                        <span className="font-bold text-slate-400 mr-1.5">#{idx + 1}</span>
                        <span className="font-bold text-slate-900 truncate">{s.name}</span>
                      </div>
                      <span className="font-mono text-[11px] font-bold text-emerald-800 shrink-0">
                        {board.metric(s)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Comprehensive Student Tracking Table */}
      <DataTable
        loading={loadingWide}
        rows={wideData?.items || []}
        rowKey={(r) => r.studentId}
        emptyMessage="No students match the selected analytics filters."
        page={wideData?.pagination.page || 1}
        totalPages={wideData?.pagination.totalPages || 1}
        total={wideData?.pagination.total || 0}
        onPageChange={setWidePage}
        columns={[
          {
            key: 'student',
            header: 'Student',
            render: (r) => (
              <div className="flex items-center gap-2.5">
                <CharacterAvatar seed={r.name || r.email} size={30} />
                <div>
                  <div className="font-extrabold text-slate-900">{r.name}</div>
                  <div className="text-[11px] text-slate-500">
                    {r.email} {r.college ? `• ${r.college}` : ''}
                  </div>
                </div>
              </div>
            ),
          },
          {
            key: 'questions',
            header: 'Solved / Attempted',
            render: (r) => (
              <div>
                <span className="font-black text-emerald-700">{r.questionsSolved}</span>
                <span className="text-slate-400"> / </span>
                <span className="font-bold text-slate-800">{r.questionsAttempted}</span>
                <div className="text-[10px] text-slate-500">
                  {r.totalSubmissions} subs • {r.accuracy}% AC
                </div>
              </div>
            ),
          },
          {
            key: 'topics',
            header: 'Topics (Done / In-Prog)',
            render: (r) => (
              <div className="text-xs">
                <span className="font-bold text-blue-700">{r.topicsCompleted} done</span>
                {' • '}
                <span className="text-amber-700 font-semibold">{r.topicsInProgress} active</span>
              </div>
            ),
          },
          {
            key: 'tests',
            header: 'Tests (Attended / Missed)',
            render: (r) => (
              <div className="text-xs">
                <span className="font-bold text-slate-800">
                  {r.testsCompleted}/{r.testsAssigned} done
                </span>
                {r.testsMissed > 0 && (
                  <span className="ml-1.5 px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold">
                    {r.testsMissed} missed
                  </span>
                )}
                {r.testsIncomplete > 0 && (
                  <span className="ml-1 px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold">
                    {r.testsIncomplete} inc
                  </span>
                )}
              </div>
            ),
          },
          {
            key: 'streak',
            header: 'Streak & Active Days',
            render: (r) => (
              <div className="text-xs">
                <span className="font-bold text-orange-600">{r.currentStreak}d</span>
                <span className="text-slate-400"> (best {r.longestStreak}d)</span>
                <div className="text-[10px] text-slate-500">{r.totalActiveDays} active days</div>
              </div>
            ),
          },
          {
            key: 'status',
            header: 'Activity Status',
            render: (r) =>
              r.activityStatus === 'ACTIVE' ? (
                <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold">
                  Active
                </span>
              ) : r.activityStatus === 'INACTIVE_7D' ? (
                <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold">
                  Inactive &gt;7d
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold">
                  Never Active
                </span>
              ),
          },
          {
            key: 'action',
            header: 'Profile',
            className: 'text-right',
            render: (r) => (
              <Button
                variant="secondary"
                size="sm"
                icon={BarChart3}
                onClick={() =>
                  onInspectStudent(r.studentId, {
                    id: r.studentId,
                    name: r.name,
                    email: r.email,
                  })
                }
              >
                Open 360° Profile
              </Button>
            ),
          },
        ]}
      />

      {/* Topic-Wise Batch Completion Matrix */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5 text-emerald-700" />
            Topic-Wise Cohort Completion Matrix
          </span>
          <span className="text-[11px] text-slate-500">
            Across {wideData?.summary.totalStudents ?? 0} filtered students
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/70 text-[10px] font-extrabold uppercase text-slate-400 border-b border-slate-200">
                <th className="py-2.5 px-3">Topic</th>
                <th className="py-2.5 px-3 text-right">Questions</th>
                <th className="py-2.5 px-3 text-right">Students Completed</th>
                <th className="py-2.5 px-3 text-right">Students In Progress</th>
                <th className="py-2.5 px-3 text-right">Students Not Started</th>
                <th className="py-2.5 px-3">Avg Cohort Completion</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(wideData?.topicWiseBatchCompletion || []).map((tp) => (
                <tr key={tp.topicId} className="hover:bg-slate-50/80">
                  <td className="py-2.5 px-3 font-bold text-slate-900">{tp.topicName}</td>
                  <td className="py-2.5 px-3 text-right font-mono text-slate-600">
                    {tp.totalQuestions}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-700">
                    {tp.studentsCompletedTopic}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-semibold text-blue-700">
                    {tp.studentsInProgressTopic}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-slate-500">
                    {tp.studentsNotStartedTopic}
                  </td>
                  <td className="py-2.5 px-3 w-48">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-emerald-600"
                          style={{ width: `${Math.min(100, tp.avgCompletionPercentage)}%` }}
                        />
                      </div>
                      <span className="font-mono text-[10px] font-bold text-slate-700 w-9 text-right">
                        {tp.avgCompletionPercentage}%
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
