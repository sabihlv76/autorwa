"use client";

import { useActionState } from "react";
import { FormField } from "@/components/ui/FormField";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { acceptAdminInviteAction } from "@/features/admin/actions/acceptAdminInvite";
import { initialActionState } from "@/features/auth/actions/actionState";

export function AcceptInviteForm({ token, email }: { token: string; email: string }) {
  const [state, formAction] = useActionState(acceptAdminInviteAction, initialActionState);
  const errors = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="token" value={token} />
      {state.error && (
        <p className="rounded-lg border border-red-100 bg-red-50 p-3 text-center text-sm text-red-600">
          {state.error}
        </p>
      )}
      <FormField label="Email" name="email" type="email" value={email} readOnly disabled />
      <FormField
        label="New password"
        name="password"
        type="password"
        autoComplete="new-password"
        placeholder="••••••••"
        minLength={8}
        required
        errors={errors.password}
      />
      <FormField
        label="Confirm password"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        placeholder="••••••••"
        minLength={8}
        required
        errors={errors.confirmPassword}
      />
      <div className="pt-2">
        <SubmitButton pendingLabel="Setting password…">Set password &amp; continue</SubmitButton>
      </div>
    </form>
  );
}
