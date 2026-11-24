import type React from 'react';
import {
  LayoutDashboard,
  Code2,
  BookOpen,
  Sparkles,
  Database,
  Cpu,
  Laptop,
  ClipboardCheck,
  Bell,
  Users,
  Building2,
} from 'lucide-react';
import type { AdminModuleTab } from '@/components/panels/OverviewPanel';

export type AdminFeatureGroup =
  | 'Overview'
  | 'Practice Tracks'
  | 'Assessments & Broadcasts'
  | 'Students & Cohorts';

export interface AdminNavItem {
  id: AdminModuleTab;
  href: string;
  label: string;
  subtitle: string;
  group: AdminFeatureGroup;
  keywords: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const ADMIN_TAB_ROUTES: Record<AdminModuleTab, string> = {
  overview: '/overview',
  'core-cs': '/core-cs',
  questions: '/questions',
  topics: '/topics',
  'dsa-hub': '/dsa-hub',
  'system-design': '/system-design',
  development: '/development',
  tests: '/tests',
  notifications: '/notifications',
  students: '/students',
  batches: '/batches',
  submissions: '/submissions',
};

export function getAdminRoute(tab: AdminModuleTab): string {
  return ADMIN_TAB_ROUTES[tab] || '/overview';
}

export const ADMIN_FEATURE_GROUPS: AdminFeatureGroup[] = [
  'Overview',
  'Practice Tracks',
  'Assessments & Broadcasts',
  'Students & Cohorts',
];

export const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  // 1. Overview
  {
    id: 'overview',
    href: '/overview',
    label: 'Dashboard Overview',
    subtitle: 'Platform Metrics & Quick Actions',
    group: 'Overview',
    keywords: 'dashboard overview home metrics stats kpi',
    icon: LayoutDashboard,
  },

  // 2. Practice Tracks (Content Management)
  {
    id: 'core-cs',
    href: '/core-cs',
    label: 'Core CS Hub',
    subtitle: 'DBMS, OS, CN & OOP Tutorials',
    group: 'Practice Tracks',
    keywords: 'core cs dbms sql os operating systems cn computer networks oops tutorials questions',
    icon: Database,
  },
  {
    id: 'questions',
    href: '/questions',
    label: 'DSA Problem Bank',
    subtitle: 'Problems, Code & Test Cases',
    group: 'Practice Tracks',
    keywords: 'dsa questions problems testcases boilerplate solutions',
    icon: Code2,
  },
  {
    id: 'topics',
    href: '/topics',
    label: 'DSA Topics',
    subtitle: 'Curriculum Topics & Order',
    group: 'Practice Tracks',
    keywords: 'dsa topics curriculum syllabus taxonomy',
    icon: BookOpen,
  },
  {
    id: 'dsa-hub',
    href: '/dsa-hub',
    label: 'DSA Daily & Curated',
    subtitle: 'Daily Challenge & Pinned List',
    group: 'Practice Tracks',
    keywords: 'dsa hub daily challenge curated practice',
    icon: Sparkles,
  },
  {
    id: 'system-design',
    href: '/system-design',
    label: 'System Design',
    subtitle: 'HLD, LLD & Case Studies',
    group: 'Practice Tracks',
    keywords: 'system design hld lld architecture blueprints case studies',
    icon: Cpu,
  },
  {
    id: 'development',
    href: '/development',
    label: 'Development Track',
    subtitle: 'Tracks, Projects & Modules',
    group: 'Practice Tracks',
    keywords: 'development fullstack projects capstones milestones modules',
    icon: Laptop,
  },

  // 3. Assessments & Broadcasts
  {
    id: 'tests',
    href: '/tests',
    label: 'Tests & Assessments',
    subtitle: 'Timed Exams & Proctoring',
    group: 'Assessments & Broadcasts',
    keywords: 'tests assessments exams proctoring reassign attempts',
    icon: ClipboardCheck,
  },
  {
    id: 'notifications',
    href: '/notifications',
    label: 'Announcements',
    subtitle: 'Student Alerts & Broadcasts',
    group: 'Assessments & Broadcasts',
    keywords: 'notifications announcements alerts broadcasts',
    icon: Bell,
  },

  // 4. Students & Cohorts
  {
    id: 'students',
    href: '/students',
    label: 'Students Directory',
    subtitle: 'Accounts & Progress Analytics',
    group: 'Students & Cohorts',
    keywords: 'students users directory analytics progress',
    icon: Users,
  },
  {
    id: 'batches',
    href: '/batches',
    label: 'Batches & Colleges',
    subtitle: 'Cohort Groups & Enrollment',
    group: 'Students & Cohorts',
    keywords: 'batches cohorts colleges organizations enrollment',
    icon: Building2,
  },
];
