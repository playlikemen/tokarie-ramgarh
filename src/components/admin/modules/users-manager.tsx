"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ShieldAlert, UserPlus, Users } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { FormSection } from "@/components/admin/form-section";
import { EmptyState } from "@/components/shared/empty-state";
import { Field } from "@/components/shared/field";
import { StatusBadge } from "@/components/shared/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  promoteStaffAction,
  updateStaffAction,
} from "@/server/actions/admin/users";
import type {
  AdminRoleOption,
  AdminStaffMemberRow,
} from "@/server/services/admin-rbac";

interface UsersManagerProps {
  staff: AdminStaffMemberRow[];
  roles: AdminRoleOption[];
  activeSuperAdminCount: number;
  currentUserId: string;
}

const SELECT_CLASS =
  "min-h-11 w-full rounded-[var(--radius-sm)] border border-beige-300 bg-cream-50 px-3 py-2 text-base text-ink-900 transition-colors outline-none focus-visible:border-forest-700 focus-visible:outline-2 focus-visible:outline-forest-700 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60 md:text-sm";

function StaffMemberRowEditor({
  member,
  roles,
  isLastActiveSuperAdmin,
  isSelf,
  onSaved,
}: {
  member: AdminStaffMemberRow;
  roles: AdminRoleOption[];
  isLastActiveSuperAdmin: boolean;
  isSelf: boolean;
  onSaved: () => void;
}) {
  const [roleId, setRoleId] = useState(member.roleId);
  const [isActive, setIsActive] = useState(member.isActive);
  const [saving, setSaving] = useState(false);

  const selectedRole = roles.find((r) => r.id === roleId);
  const wouldRemoveLastSuperAdmin =
    isLastActiveSuperAdmin &&
    (!isActive || selectedRole?.key !== "super_admin");
  const isDirty = roleId !== member.roleId || isActive !== member.isActive;

  async function saveUpdate() {
    setSaving(true);
    const res = await updateStaffAction({
      userId: member.userId,
      roleId,
      isActive,
    });
    setSaving(false);
    if (!res.ok) {
      toast.error(res.error.message);
      setRoleId(member.roleId);
      setIsActive(member.isActive);
      return;
    }
    toast.success(`Updated staff access for ${member.name}.`);
    onSaved();
  }

  return (
    <tr>
      <td className="px-4 py-3">
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-semibold text-ink-900">{member.name}</span>
            {isSelf ? <Badge variant="info">You</Badge> : null}
            {member.roleKey === "super_admin" ? (
              <Badge variant="default">Super Admin</Badge>
            ) : null}
            {member.userStatus === "suspended" ? (
              <StatusBadge status="suspended" />
            ) : null}
          </div>
          <p className="text-xs text-ink-600">{member.email}</p>
        </div>
      </td>
      <td className="px-4 py-3">
        <select
          aria-label={`Role for ${member.name}`}
          className={SELECT_CLASS}
          value={roleId}
          onChange={(e) => setRoleId(e.target.value)}
        >
          {roles.map((role) => (
            <option key={role.id} value={role.id}>
              {role.name} ({role.key})
            </option>
          ))}
        </select>
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center gap-2">
          <Switch
            checked={isActive}
            onCheckedChange={setIsActive}
            aria-label={`Toggle active status for ${member.name}`}
          />
          <StatusBadge status={isActive ? "active" : "inactive"} />
        </div>
      </td>
      <td className="px-4 py-3 text-right">
        {wouldRemoveLastSuperAdmin ? (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-warning-600">
            <ShieldAlert className="size-3.5" aria-hidden="true" />
            <span>Last active Super Admin</span>
          </span>
        ) : isDirty && !isActive ? (
          <ConfirmDialog
            destructive
            title={`Deactivate ${member.name}?`}
            description="Deactivated staff immediately lose access to /admin and all admin actions."
            confirmLabel="Deactivate Staff"
            onConfirm={saveUpdate}
            trigger={
              <Button type="button" size="sm" variant="destructive">
                Save
              </Button>
            }
          />
        ) : (
          <Button
            type="button"
            size="sm"
            variant={isDirty ? "primary" : "outline"}
            disabled={!isDirty}
            loading={saving}
            onClick={() => void saveUpdate()}
          >
            Save
          </Button>
        )}
      </td>
    </tr>
  );
}

export function UsersManager({
  staff,
  roles,
  activeSuperAdminCount,
  currentUserId,
}: UsersManagerProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [roleId, setRoleId] = useState(
    roles.find((r) => r.key === "admin")?.id ?? roles[0]?.id ?? "",
  );
  const [promoting, setPromoting] = useState(false);

  async function handlePromote(e: React.FormEvent) {
    e.preventDefault();
    setPromoting(true);
    const res = await promoteStaffAction({ email, roleId });
    setPromoting(false);
    if (!res.ok) {
      toast.error(res.error.message);
      return;
    }
    toast.success(`Staff access granted to ${email}.`);
    setEmail("");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <FormSection
        title="Promote Existing User to Staff"
        description="Enter the email of an already-registered user account and assign a role."
      >
        <form onSubmit={handlePromote} className="grid gap-4 md:grid-cols-12">
          <div className="md:col-span-5">
            <Field id="promote-staff-email" label="User Email" required>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="staff.member@example.com"
                required
              />
            </Field>
          </div>
          <div className="md:col-span-4">
            <Field id="promote-staff-role" label="Assign Role" required>
              <select
                className={SELECT_CLASS}
                value={roleId}
                onChange={(e) => setRoleId(e.target.value)}
                required
              >
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.key})
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div className="flex items-end md:col-span-3">
            <Button type="submit" loading={promoting} className="w-full">
              <UserPlus className="size-4" aria-hidden="true" />
              <span>Grant Staff Access</span>
            </Button>
          </div>
        </form>
      </FormSection>

      <FormSection
        title={`Staff Members (${staff.length})`}
        description="Manage roles and active status. At least one active Super Admin must always remain."
      >
        {staff.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No staff members"
            description="Promote an existing user above to grant staff access."
          />
        ) : (
          <div className="overflow-x-auto rounded-[var(--radius-sm)] border border-beige-300">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-beige-300 bg-beige-200/70 text-xs font-semibold text-ink-700 uppercase">
                <tr>
                  <th className="px-4 py-2.5">Staff Member</th>
                  <th className="px-4 py-2.5">Assigned Role</th>
                  <th className="px-4 py-2.5">Active</th>
                  <th className="px-4 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-beige-300 bg-cream-50">
                {staff.map((member) => (
                  <StaffMemberRowEditor
                    key={`${member.userId}-${member.roleId}-${String(member.isActive)}`}
                    member={member}
                    roles={roles}
                    isSelf={member.userId === currentUserId}
                    isLastActiveSuperAdmin={
                      member.isActive &&
                      member.roleKey === "super_admin" &&
                      activeSuperAdminCount <= 1
                    }
                    onSaved={() => router.refresh()}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </FormSection>
    </div>
  );
}
