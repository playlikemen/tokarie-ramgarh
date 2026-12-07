"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Lock, Plus, Shield } from "lucide-react";
import { toast } from "sonner";
import { FormSection } from "@/components/admin/form-section";
import { Field } from "@/components/shared/field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import {
  createRoleAction,
  updateRoleAction,
} from "@/server/actions/admin/roles";
import type { Permission } from "@/server/rbac/permissions";
import type { AdminRoleDetail } from "@/server/services/admin-rbac";

interface PermissionInfo {
  key: Permission;
  description: string;
}

interface RolesManagerProps {
  roles: AdminRoleDetail[];
  permissionCatalogue: PermissionInfo[];
}

function groupPermissions(catalogue: PermissionInfo[]) {
  const groups = new Map<string, PermissionInfo[]>();
  for (const item of catalogue) {
    const prefix = item.key.split(".")[0] ?? "general";
    const groupLabel = (() => {
      switch (prefix) {
        case "dashboard":
          return "Dashboard";
        case "products":
        case "categories":
          return "Catalog & Categories";
        case "inventory":
          return "Inventory";
        case "orders":
          return "Orders & Fulfilment";
        case "customers":
          return "Customers";
        case "sellers":
        case "localities":
          return "Sellers & Localities";
        case "coupons":
        case "reviews":
        case "content":
          return "Marketing & Content";
        case "settings":
        case "staff":
        case "roles":
        case "audit":
          return "Administration & Security";
        default:
          return "Other";
      }
    })();

    const list = groups.get(groupLabel) ?? [];
    list.push(item);
    groups.set(groupLabel, list);
  }
  return Array.from(groups.entries());
}

function RoleCardEditor({
  role,
  groupedPermissions,
  onSaved,
}: {
  role: AdminRoleDetail;
  groupedPermissions: Array<[string, PermissionInfo[]]>;
  onSaved: () => void;
}) {
  const [name, setName] = useState(role.name);
  const [description, setDescription] = useState(role.description ?? "");
  const [selected, setSelected] = useState<Set<Permission>>(
    () => new Set(role.permissions),
  );
  const [saving, setSaving] = useState(false);

  const isLocked = role.isSystem || role.key === "super_admin";

  function toggle(perm: Permission) {
    if (isLocked) return;
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(perm)) next.delete(perm);
      else next.add(perm);
      return next;
    });
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (isLocked) return;
    setSaving(true);
    const res = await updateRoleAction({
      id: role.id,
      name,
      description: description || null,
      permissions: Array.from(selected),
    });
    setSaving(false);
    if (!res.ok) {
      toast.error(res.error.message);
      return;
    }
    toast.success(`Role "${name}" updated.`);
    onSaved();
  }

  return (
    <FormSection
      title={role.name}
      description={role.description ?? `Role key: ${role.key}`}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="font-mono">
            {role.key}
          </Badge>
          <Badge variant="secondary" className="tabular-nums">
            {role.staffCount} staff
          </Badge>
          {isLocked ? (
            <Badge variant="default">
              <Lock className="size-3" aria-hidden="true" />
              <span>
                {role.key === "super_admin"
                  ? "Super Admin Locked"
                  : "System Role"}
              </span>
            </Badge>
          ) : (
            <Badge variant="info">Custom Role</Badge>
          )}
        </div>
      }
    >
      <form onSubmit={handleSave} className="space-y-4">
        {!isLocked ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id={`role-name-${role.id}`} label="Role Name" required>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </Field>
            <Field id={`role-desc-${role.id}`} label="Description">
              <Input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </Field>
          </div>
        ) : (
          <p className="text-xs text-ink-600">
            {role.key === "super_admin"
              ? "The super_admin role is locked server-side and always retains full permissions including roles.manage."
              : "Built-in system role permissions are read-only. Create a custom role to tailor permissions."}
          </p>
        )}

        <div className="grid gap-4 md:grid-cols-2">
          {groupedPermissions.map(([groupName, perms]) => (
            <div
              key={groupName}
              className="space-y-2 rounded-[var(--radius-sm)] border border-beige-300 bg-cream-100 p-3"
            >
              <p className="text-xs font-semibold tracking-[0.04em] text-ink-700 uppercase">
                {groupName}
              </p>
              <div className="space-y-2">
                {perms.map((p) => {
                  const checked = selected.has(p.key);
                  return (
                    <label
                      key={p.key}
                      className="flex cursor-pointer items-start gap-2.5 text-xs"
                    >
                      <Checkbox
                        checked={checked}
                        disabled={isLocked}
                        onCheckedChange={() => toggle(p.key)}
                      />
                      <span className="leading-tight">
                        <strong className="block font-mono text-ink-900">
                          {p.key}
                        </strong>
                        <span className="text-ink-600">{p.description}</span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {!isLocked ? (
          <Button type="submit" loading={saving}>
            Save Role Permissions
          </Button>
        ) : null}
      </form>
    </FormSection>
  );
}

export function RolesManager({
  roles,
  permissionCatalogue,
}: RolesManagerProps) {
  const router = useRouter();
  const grouped = useMemo(
    () => groupPermissions(permissionCatalogue),
    [permissionCatalogue],
  );

  const [createOpen, setCreateOpen] = useState(false);
  const [newKey, setNewKey] = useState("");
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newPerms, setNewPerms] = useState<Set<Permission>>(
    () => new Set(["dashboard.view"]),
  );
  const [creating, setCreating] = useState(false);

  function toggleNewPerm(perm: Permission) {
    setNewPerms((prev) => {
      const next = new Set(prev);
      if (next.has(perm)) next.delete(perm);
      else next.add(perm);
      return next;
    });
  }

  async function handleCreateRole(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    const res = await createRoleAction({
      key: newKey.trim().toLowerCase(),
      name: newName,
      description: newDesc || null,
      permissions: Array.from(newPerms),
    });
    setCreating(false);
    if (!res.ok) {
      toast.error(res.error.message);
      return;
    }
    toast.success(`Custom role "${res.data.name}" created.`);
    setCreateOpen(false);
    setNewKey("");
    setNewName("");
    setNewDesc("");
    setNewPerms(new Set(["dashboard.view"]));
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-md)] border border-beige-300 bg-cream-50 p-4">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-[var(--radius-sm)] bg-forest-100 text-forest-700">
            <Shield className="size-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-lg text-ink-900">
              Role-Based Access Control
            </h2>
            <p className="text-xs text-ink-600">
              System roles are protected; create custom roles for granular staff
              access.
            </p>
          </div>
        </div>

        <Sheet open={createOpen} onOpenChange={setCreateOpen}>
          <SheetTrigger asChild>
            <Button type="button">
              <Plus className="size-4" aria-hidden="true" />
              <span>Create Custom Role</span>
            </Button>
          </SheetTrigger>
          <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
            <SheetHeader>
              <SheetTitle>Create Custom Role</SheetTitle>
              <SheetDescription>
                Define a custom permission set for specialized staff members.
              </SheetDescription>
            </SheetHeader>

            <form onSubmit={handleCreateRole} className="space-y-4 p-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field
                  id="new-role-key"
                  label="Role Key"
                  required
                  hint="Lowercase letters, numbers, underscores"
                >
                  <Input
                    value={newKey}
                    onChange={(e) => setNewKey(e.target.value)}
                    placeholder="e.g. content_editor"
                    required
                  />
                </Field>
                <Field id="new-role-name" label="Role Name" required>
                  <Input
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. Content Editor"
                    required
                  />
                </Field>
              </div>

              <Field id="new-role-desc" label="Description">
                <Textarea
                  rows={2}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                />
              </Field>

              <div className="space-y-3">
                <p className="text-sm font-medium text-ink-900">
                  Permissions ({newPerms.size} selected)
                </p>
                {grouped.map(([groupName, perms]) => (
                  <div
                    key={groupName}
                    className="space-y-2 rounded-[var(--radius-sm)] border border-beige-300 bg-cream-100 p-3"
                  >
                    <p className="text-xs font-semibold text-ink-700 uppercase">
                      {groupName}
                    </p>
                    {perms.map((p) => (
                      <label
                        key={p.key}
                        className="flex cursor-pointer items-start gap-2.5 text-xs"
                      >
                        <Checkbox
                          checked={newPerms.has(p.key)}
                          onCheckedChange={() => toggleNewPerm(p.key)}
                        />
                        <span>
                          <strong className="block font-mono text-ink-900">
                            {p.key}
                          </strong>
                          <span className="text-ink-600">{p.description}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2 border-t border-beige-300 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setCreateOpen(false)}
                  disabled={creating}
                >
                  Cancel
                </Button>
                <Button type="submit" loading={creating}>
                  Create Role
                </Button>
              </div>
            </form>
          </SheetContent>
        </Sheet>
      </div>

      {roles.map((role) => (
        <RoleCardEditor
          key={`${role.id}-${role.updatedAt.toString()}`}
          role={role}
          groupedPermissions={grouped}
          onSaved={() => router.refresh()}
        />
      ))}
    </div>
  );
}
