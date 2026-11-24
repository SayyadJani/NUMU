'use client';

import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import type { Role } from '@/lib/api';
import {
  Modal,
  Button,
  FormField,
  Input,
  Select,
  Toggle,
} from '@/components/ui/primitives';

export interface UserFormState {
  id?: string;
  name: string;
  email: string;
  username: string;
  password: string;
  role: Role;
  isActive: boolean;
  college: string;
  gradYear: string;
}

export const emptyUserForm = (): UserFormState => ({
  name: '',
  email: '',
  username: '',
  password: '',
  role: 'STUDENT',
  isActive: true,
  college: '',
  gradYear: '2027',
});

export function UserFormModal({
  open,
  onClose,
  form,
  setForm,
  saving,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  form: UserFormState;
  setForm: React.Dispatch<React.SetStateAction<UserFormState>>;
  saving: boolean;
  onSave: () => void;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={form.id ? `Edit User: ${form.name || form.email}` : 'Enroll New Student / Staff User'}
      subtitle="Manage credentials, platform role, college affiliation, and account access"
      maxWidth="max-w-xl"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button icon={CheckCircle2} loading={saving} onClick={onSave}>
            {form.id ? 'Save Changes' : 'Create Account'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField label="Full Name" required>
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Aarav Sharma"
            />
          </FormField>

          <FormField label="Username Handle">
            <Input
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              placeholder="aaravsharma"
            />
          </FormField>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField label="Email Address" required>
            <Input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="student@college.edu"
            />
          </FormField>

          <FormField
            label={form.id ? 'Reset Password' : 'Password'}
            hint={form.id ? 'Leave blank to keep current' : 'Default: Student@123'}
          >
            <Input
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="••••••••"
            />
          </FormField>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <FormField label="Platform Role">
            <Select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value as Role })}
            >
              <option value="STUDENT">STUDENT</option>
              <option value="TRAINER">TRAINER</option>
              <option value="COLLEGE_ADMIN">COLLEGE_ADMIN</option>
              <option value="PLATFORM_ADMIN">PLATFORM_ADMIN</option>
            </Select>
          </FormField>

          <FormField label="College / Institution">
            <Input
              value={form.college}
              onChange={(e) => setForm({ ...form, college: e.target.value })}
              placeholder="IIT Hyderabad"
            />
          </FormField>

          <FormField label="Graduation Year">
            <Input
              type="number"
              value={form.gradYear}
              onChange={(e) => setForm({ ...form, gradYear: e.target.value })}
              placeholder="2027"
            />
          </FormField>
        </div>

        <Toggle
          checked={form.isActive}
          onChange={(val) => setForm({ ...form, isActive: val })}
          label="Account Active"
          description="Suspended users cannot sign in or attempt assessments."
        />
      </div>
    </Modal>
  );
}
