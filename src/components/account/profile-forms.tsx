"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Eye, EyeOff, LogOut } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { Field } from "@/components/shared/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";
import {
  changePasswordAction,
  updateProfileAction,
} from "@/server/actions/account";
import {
  changePasswordSchema,
  updateProfileSchema,
} from "@/server/validators/account";

export function AccountSignOutButton() {
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await authClient.signOut();
      toast.success("You have signed out.");
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- full load drops cached signed-in pages
      window.location.assign("/");
    } catch {
      toast.error("Could not sign out cleanly. Please try again.");
      setSigningOut(false);
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      loading={signingOut}
      onClick={handleSignOut}
    >
      <LogOut className="size-4" aria-hidden="true" />
      <span>Sign Out</span>
    </Button>
  );
}

interface ProfileFormsProps {
  initialName: string;
  email: string;
  initialPhone: string;
}

export function ProfileForms({
  initialName,
  email,
  initialPhone,
}: ProfileFormsProps) {
  const router = useRouter();

  const [name, setName] = useState(initialName);
  const [phone, setPhone] = useState(initialPhone);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileErrors, setProfileErrors] = useState<Record<string, string[]>>(
    {},
  );

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordErrors, setPasswordErrors] = useState<
    Record<string, string[]>
  >({});

  async function handleProfileSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setProfileErrors({});

    const parsed = updateProfileSchema.safeParse({ name, phone });
    if (!parsed.success) {
      const flattened = z.flattenError(parsed.error);
      setProfileErrors(flattened.fieldErrors);
      toast.error(
        flattened.formErrors[0] ?? "Please check the highlighted profile fields.",
      );
      return;
    }

    setSavingProfile(true);
    const res = await updateProfileAction(parsed.data);
    setSavingProfile(false);

    if (!res.ok) {
      setProfileErrors(res.error.fieldErrors ?? {});
      toast.error(res.error.message);
      return;
    }

    toast.success("Profile updated.");
    router.refresh();
  }

  async function handlePasswordSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPasswordErrors({});

    const parsed = changePasswordSchema.safeParse({
      currentPassword,
      newPassword,
      confirmPassword,
    });
    if (!parsed.success) {
      const flattened = z.flattenError(parsed.error);
      setPasswordErrors(flattened.fieldErrors);
      toast.error(
        flattened.formErrors[0] ?? "Please review the password fields.",
      );
      return;
    }

    setSavingPassword(true);
    const res = await changePasswordAction(parsed.data);
    setSavingPassword(false);

    if (!res.ok) {
      setPasswordErrors(res.error.fieldErrors ?? {});
      toast.error(res.error.message);
      return;
    }

    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    toast.success("Password changed successfully.");
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
      <section className="rounded-[var(--radius-lg)] border border-beige-300 bg-cream-50 p-6 shadow-[var(--shadow-card)]">
        <div className="mb-5 space-y-1">
          <h2 className="font-display text-xl text-ink-900">
            Personal Details
          </h2>
          <p className="text-xs text-ink-600">
            Keep your name and mobile number up to date for order updates.
          </p>
        </div>

        <form onSubmit={handleProfileSubmit} className="space-y-4" noValidate>
          <Field
            id="profile-email"
            label="Email address"
            hint="Used to sign in and receive order notifications."
          >
            <Input type="email" value={email} disabled readOnly />
          </Field>

          <Field
            id="profile-name"
            label="Full name"
            error={profileErrors.name?.[0]}
            required
          >
            <Input
              type="text"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </Field>

          <Field
            id="profile-phone"
            label="10-digit Mobile number"
            error={profileErrors.phone?.[0]}
            required
          >
            <Input
              type="tel"
              inputMode="numeric"
              maxLength={10}
              value={phone}
              onChange={(e) =>
                setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))
              }
              placeholder="9876543210"
              required
            />
          </Field>

          <Button type="submit" variant="primary" loading={savingProfile}>
            Save Changes
          </Button>
        </form>
      </section>

      <section className="rounded-[var(--radius-lg)] border border-beige-300 bg-cream-50 p-6 shadow-[var(--shadow-card)]">
        <div className="mb-5 space-y-1">
          <h2 className="font-display text-xl text-ink-900">
            Change Password
          </h2>
          <p className="text-xs text-ink-600">
            Use a strong password of at least 8 characters.
          </p>
        </div>

        <form onSubmit={handlePasswordSubmit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <label
              htmlFor="profile-current-password"
              className="text-sm font-medium text-ink-900"
            >
              <span>Current password</span>
              <span className="ml-0.5 text-danger-600" aria-hidden="true">
                *
              </span>
            </label>
            <div className="relative">
              <Input
                id="profile-current-password"
                type={showCurrent ? "text" : "password"}
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                aria-invalid={
                  passwordErrors.currentPassword?.[0] ? true : undefined
                }
                aria-describedby={
                  passwordErrors.currentPassword?.[0]
                    ? "profile-current-pw-error"
                    : undefined
                }
                className="pr-11"
                required
              />
              <button
                type="button"
                onClick={() => setShowCurrent((prev) => !prev)}
                aria-label={
                  showCurrent ? "Hide current password" : "Show current password"
                }
                aria-pressed={showCurrent}
                className="absolute top-1/2 right-1.5 flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-[var(--radius-sm)] text-ink-600 hover:bg-beige-200 hover:text-ink-900"
              >
                {showCurrent ? (
                  <EyeOff className="size-4" aria-hidden="true" />
                ) : (
                  <Eye className="size-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {passwordErrors.currentPassword?.[0] ? (
              <p
                id="profile-current-pw-error"
                role="alert"
                aria-live="polite"
                className="text-xs font-medium text-danger-600"
              >
                {passwordErrors.currentPassword[0]}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="profile-new-password"
              className="text-sm font-medium text-ink-900"
            >
              <span>New password</span>
              <span className="ml-0.5 text-danger-600" aria-hidden="true">
                *
              </span>
            </label>
            <div className="relative">
              <Input
                id="profile-new-password"
                type={showNew ? "text" : "password"}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                aria-invalid={passwordErrors.newPassword?.[0] ? true : undefined}
                aria-describedby={
                  passwordErrors.newPassword?.[0]
                    ? "profile-new-pw-error"
                    : undefined
                }
                className="pr-11"
                required
              />
              <button
                type="button"
                onClick={() => setShowNew((prev) => !prev)}
                aria-label={showNew ? "Hide new password" : "Show new password"}
                aria-pressed={showNew}
                className="absolute top-1/2 right-1.5 flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-[var(--radius-sm)] text-ink-600 hover:bg-beige-200 hover:text-ink-900"
              >
                {showNew ? (
                  <EyeOff className="size-4" aria-hidden="true" />
                ) : (
                  <Eye className="size-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {passwordErrors.newPassword?.[0] ? (
              <p
                id="profile-new-pw-error"
                role="alert"
                aria-live="polite"
                className="text-xs font-medium text-danger-600"
              >
                {passwordErrors.newPassword[0]}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="profile-confirm-password"
              className="text-sm font-medium text-ink-900"
            >
              <span>Confirm new password</span>
              <span className="ml-0.5 text-danger-600" aria-hidden="true">
                *
              </span>
            </label>
            <div className="relative">
              <Input
                id="profile-confirm-password"
                type={showConfirm ? "text" : "password"}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                aria-invalid={
                  passwordErrors.confirmPassword?.[0] ? true : undefined
                }
                aria-describedby={
                  passwordErrors.confirmPassword?.[0]
                    ? "profile-confirm-pw-error"
                    : undefined
                }
                className="pr-11"
                required
              />
              <button
                type="button"
                onClick={() => setShowConfirm((prev) => !prev)}
                aria-label={
                  showConfirm ? "Hide confirm password" : "Show confirm password"
                }
                aria-pressed={showConfirm}
                className="absolute top-1/2 right-1.5 flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-[var(--radius-sm)] text-ink-600 hover:bg-beige-200 hover:text-ink-900"
              >
                {showConfirm ? (
                  <EyeOff className="size-4" aria-hidden="true" />
                ) : (
                  <Eye className="size-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {passwordErrors.confirmPassword?.[0] ? (
              <p
                id="profile-confirm-pw-error"
                role="alert"
                aria-live="polite"
                className="text-xs font-medium text-danger-600"
              >
                {passwordErrors.confirmPassword[0]}
              </p>
            ) : null}
          </div>

          <Button type="submit" variant="secondary" loading={savingPassword}>
            Update Password
          </Button>
        </form>
      </section>
    </div>
  );
}
