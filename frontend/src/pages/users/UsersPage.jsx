import { useState } from 'react';
import { KeyRound } from 'lucide-react';
import { toast } from 'sonner';
import CrudPage from '../../components/common/CrudPage';
import FormModal from '../../components/common/FormModal';
import StatusBadge from '../../components/common/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { userService } from '../../services/resources';
import { formatDate } from '../../utils/format';
import { ROLES, statusLabel } from '../../utils/status';

const ROLE_OPTIONS = ROLES.map((r) => ({ value: r, label: statusLabel(r) }));

const CREATE_FIELDS = [
  { name: 'fullName', label: 'Full name', required: true, maxLength: 100 },
  { name: 'email', label: 'Email', type: 'email', required: true },
  { name: 'password', label: 'Temporary password', type: 'password', required: true, minLength: 8, maxLength: 72 },
  { name: 'role', label: 'Role', type: 'select', required: true, options: ROLE_OPTIONS },
];

const EDIT_FIELDS = [
  { name: 'fullName', label: 'Full name', required: true, maxLength: 100, span: 2 },
  { name: 'role', label: 'Role', type: 'select', required: true, options: ROLE_OPTIONS },
  { name: 'enabled', label: 'Active', type: 'checkbox', checkboxLabel: 'Account is active (can sign in)' },
];

export default function UsersPage() {
  const { user: me } = useAuth();
  const [resetUser, setResetUser] = useState(null);

  const columns = [
    { key: 'fullName', header: 'Name', render: (u) => <span className="font-medium text-slate-900">{u.fullName}{u.email === me.email ? ' (you)' : ''}</span> },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: (u) => <StatusBadge status={u.role} /> },
    { key: 'enabled', header: 'Status', render: (u) => (
      <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${u.enabled ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-slate-100 text-slate-600 ring-slate-200'}`}>{u.enabled ? 'Active' : 'Deactivated'}</span>
    ) },
    { key: 'createdAt', header: 'Created', render: (u) => formatDate(u.createdAt) },
  ];

  const reset = async ({ newPassword }) => {
    await userService.resetPassword(resetUser.id, newPassword);
    toast.success(`Password reset for ${resetUser.email}`);
    setResetUser(null);
  };

  return (
    <>
      <CrudPage
        title="Users & roles" subtitle="Create accounts, assign roles and deactivate access." entity="User"
        service={userService} columns={columns} createFields={CREATE_FIELDS} editFields={EDIT_FIELDS} rowName={(u) => u.email}
        allowDelete={false} searchPlaceholder="Search by name or email…"
        filters={[
          { param: 'role', label: 'All roles', options: ROLE_OPTIONS },
          { param: 'enabled', label: 'Any status', options: [{ value: 'true', label: 'Active' }, { value: 'false', label: 'Deactivated' }] },
        ]}
        toDefaults={(u) => ({ fullName: u.fullName, role: u.role, enabled: u.enabled })}
        extraActions={[{ label: 'Reset password', icon: KeyRound, onClick: (u) => setResetUser(u) }]}
      />
      <FormModal
        open={Boolean(resetUser)} title={`Reset password for ${resetUser?.email ?? ''}`} submitLabel="Reset password" size="sm"
        fields={[{ name: 'newPassword', label: 'New password', type: 'password', required: true, minLength: 8, maxLength: 72, span: 2 }]}
        defaults={{ newPassword: '' }} onSubmit={reset} onClose={() => setResetUser(null)}
      />
    </>
  );
}
