"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { Modal } from "@/components/ui/Modal";
import { SelectField } from "@/components/ui/SelectField";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { inviteAdminAction, type InviteAdminState } from "@/features/admin/actions/inviteAdmin";
import {
  changeAdminRoleAction,
  resendAdminInviteAction,
  setAdminActiveAction,
} from "@/features/admin/actions/manageAdmin";
import { ADMIN_ROLES, ROLE_INFO, roleLabel, type AdminRole } from "@/lib/auth/adminPermissions";
import type { AdminMember } from "@/repositories/adminRepository";

type RowStatus = "active" | "deactivated" | "invite_pending" | "invite_expired";

function statusOf(member: AdminMember): RowStatus {
  if (member.accountStatus !== "active") return "deactivated";
  if (!member.hasPassword) {
    const expired = !member.inviteExpiresAt || new Date(member.inviteExpiresAt) <= new Date();
    return expired ? "invite_expired" : "invite_pending";
  }
  return "active";
}

const STATUS_STYLE: Record<RowStatus, { className: string; label: string }> = {
  active: { className: "bg-green-100 text-green-700", label: "Active" },
  deactivated: { className: "bg-red-50 text-red-600", label: "Deactivated" },
  invite_pending: { className: "bg-amber-100 text-amber-700", label: "Invite pending" },
  invite_expired: { className: "bg-zinc-100 text-zinc-500", label: "Invite expired" },
};

function StatusPill({ status }: { status: RowStatus }) {
  const { className, label } = STATUS_STYLE[status];
  return (
    <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${className}`}>
      {label}
    </span>
  );
}

// Fixed locale and zone, so the server render and the browser agree.
const dateTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Africa/Kigali",
  dateStyle: "medium",
  timeStyle: "short",
});

type Toast = { kind: "success" | "error"; message: string };

function useToast() {
  const [toast, setToast] = useState<Toast | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  function show(kind: Toast["kind"], message: string) {
    if (timer.current) clearTimeout(timer.current);
    setToast({ kind, message });
    timer.current = setTimeout(() => setToast(null), 3500);
  }
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  return { toast, success: (m: string) => show("success", m), error: (m: string) => show("error", m) };
}

function ToastView({ toast }: { toast: Toast | null }) {
  if (!toast) return null;
  return (
    <div
      role="status"
      className={`animate-dropdown-in fixed bottom-24 left-1/2 z-[60] -translate-x-1/2 rounded-lg px-4 py-2.5 text-sm font-medium text-white shadow-lg md:bottom-6 ${
        toast.kind === "success" ? "bg-black" : "bg-red-600"
      }`}
    >
      {toast.message}
    </div>
  );
}

const TH = "whitespace-nowrap px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider text-zinc-400";

const initialInviteState: InviteAdminState = { success: false };

/** No email provider yet: the Super Admin copies the link and passes it on. */
function InviteLink({ name, url, onDone }: { name: string; url: string; onDone: () => void }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-zinc-600">
        Send this link to <span className="font-semibold text-black">{name}</span> privately, for
        example on WhatsApp. They set their own password with it. It works once and expires in 48
        hours.
      </p>
      <div className="flex items-center gap-2">
        <input
          readOnly
          value={url}
          onFocus={(e) => e.currentTarget.select()}
          aria-label="Invite link"
          className="min-w-0 flex-1 rounded-md border border-zinc-300 bg-zinc-50 px-3 py-2 font-mono text-xs text-zinc-700"
        />
        <Button type="button" variant="ghost" onClick={copy} className="shrink-0">
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>
      <Button type="button" onClick={onDone} className="w-full">
        Done
      </Button>
    </div>
  );
}

function InviteForm({
  onCancel,
  onInvited,
}: {
  onCancel: () => void;
  onInvited: (name: string, url: string) => void;
}) {
  const [state, formAction] = useActionState(inviteAdminAction, initialInviteState);
  const errors = state.fieldErrors ?? {};

  useEffect(() => {
    if (state.success && state.inviteUrl) onInvited(state.inviteeName ?? "them", state.inviteUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  return (
    <form action={formAction} className="space-y-4">
      {state.error && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
          {state.error}
        </p>
      )}
      <FormField label="Name" name="name" required errors={errors.name} />
      <FormField label="Email" name="email" type="email" required errors={errors.email} />
      <SelectField label="Role" name="role" defaultValue="moderator" errors={errors.role}>
        {ADMIN_ROLES.map((role) => (
          <option key={role} value={role}>
            {ROLE_INFO[role].label}
          </option>
        ))}
      </SelectField>
      <p className="text-xs text-zinc-400">
        You&rsquo;ll get a link to send them, which they use to set their own password. The link
        expires in 48 hours.
      </p>
      <div className="flex gap-3 pt-1">
        <Button type="button" variant="ghost" onClick={onCancel} className="flex-1">
          Cancel
        </Button>
        <div className="flex-1">
          <SubmitButton pendingLabel="Creating…">Create invite</SubmitButton>
        </div>
      </div>
    </form>
  );
}

function RoleSelect({
  member,
  onChange,
}: {
  member: AdminMember;
  onChange: (member: AdminMember, role: AdminRole) => Promise<boolean>;
}) {
  const [value, setValue] = useState<AdminRole>(member.role);
  const [isPending, startTransition] = useTransition();

  return (
    <select
      value={value}
      disabled={isPending}
      aria-label={`Role for ${member.name}`}
      onChange={(e) => {
        const next = e.target.value as AdminRole;
        setValue(next);
        startTransition(async () => {
          if (!(await onChange(member, next))) setValue(member.role);
        });
      }}
      className="rounded-lg border border-zinc-200 bg-white px-2 py-1 text-xs font-semibold text-zinc-700 focus:border-accent focus:outline-none disabled:opacity-50"
    >
      {ADMIN_ROLES.map((role) => (
        <option key={role} value={role}>
          {ROLE_INFO[role].label}
        </option>
      ))}
    </select>
  );
}

type Dialog =
  | { kind: "closed" }
  | { kind: "invite" }
  | { kind: "link"; name: string; url: string }
  | { kind: "confirm"; member: AdminMember; action: "deactivate" | "reactivate" };

export function AdminTeamClient({
  members,
  viewerId,
  canManage,
}: {
  members: AdminMember[];
  viewerId: string;
  canManage: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const [dialog, setDialog] = useState<Dialog>({ kind: "closed" });
  const [isPending, startTransition] = useTransition();

  const close = () => setDialog({ kind: "closed" });

  async function handleRoleChange(member: AdminMember, role: AdminRole) {
    const result = await changeAdminRoleAction(member.id, role);
    if (!result.success) {
      toast.error(result.error ?? "Failed to change role");
      return false;
    }
    toast.success(`${member.name}'s role updated to ${roleLabel(role)}`);
    router.refresh();
    return true;
  }

  function handleConfirmedToggle() {
    if (dialog.kind !== "confirm") return;
    const { member, action } = dialog;
    startTransition(async () => {
      const result = await setAdminActiveAction(member.id, action === "reactivate");
      close();
      if (!result.success) {
        toast.error(result.error ?? "Action failed");
        return;
      }
      toast.success(action === "deactivate" ? `${member.name} deactivated` : `${member.name} reactivated`);
      router.refresh();
    });
  }

  function handleResend(member: AdminMember) {
    startTransition(async () => {
      const result = await resendAdminInviteAction(member.id);
      if (!result.success || !result.inviteUrl) {
        toast.error(result.error ?? "Failed to resend invite");
        return;
      }
      setDialog({ kind: "link", name: member.name, url: result.inviteUrl });
      router.refresh();
    });
  }

  return (
    <div>
      <ToastView toast={toast.toast} />

      <AdminPageHeader
        title="Admin team"
        subtitle="Who has access to the admin console, and what they can do."
        breadcrumbs={[{ label: "Administration" }, { label: "Admin team" }]}
        action={
          canManage ? (
            <Button type="button" onClick={() => setDialog({ kind: "invite" })}>
              <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" aria-hidden="true">
                <path
                  d="M15 19c0-2.8-2.7-5-6-5s-6 2.2-6 5M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm10-3v6m3-3h-6"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              Invite admin
            </Button>
          ) : undefined
        }
      />

      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[420px] md:min-w-[820px]">
            <thead className="border-b border-zinc-100 bg-zinc-50">
              <tr>
                <th className={TH}>Name</th>
                {/* Email, last sign-in and added-by come back from tablet width
                    up; name, role, status and actions already fit a phone. */}
                <th className={`hidden md:table-cell ${TH}`}>Email</th>
                <th className={TH}>Role</th>
                <th className={TH}>Status</th>
                <th className={`hidden md:table-cell ${TH}`}>Last sign-in</th>
                <th className={`hidden md:table-cell ${TH}`}>Added by</th>
                <th className={TH}>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-50">
              {members.map((member) => {
                const status = statusOf(member);
                const isSelf = member.id === viewerId;
                return (
                  <tr key={member.id} className="hover:bg-zinc-50/60">
                    <td className="px-4 py-3.5 text-sm font-semibold text-black">
                      {member.name}
                      {isSelf && (
                        <span className="ml-2 text-[10px] font-bold uppercase text-zinc-400">You</span>
                      )}
                    </td>
                    <td className="hidden px-4 py-3.5 text-xs text-zinc-500 md:table-cell">
                      {member.email}
                    </td>
                    <td className="px-4 py-3.5">
                      {canManage && !isSelf ? (
                        <RoleSelect
                          key={`${member.id}-${member.role}`}
                          member={member}
                          onChange={handleRoleChange}
                        />
                      ) : (
                        <span className="text-xs font-semibold text-zinc-700">{roleLabel(member.role)}</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusPill status={status} />
                    </td>
                    <td className="hidden px-4 py-3.5 text-xs text-zinc-500 md:table-cell">
                      {member.lastLoginAt ? dateTime.format(new Date(member.lastLoginAt)) : "Never"}
                    </td>
                    <td className="hidden px-4 py-3.5 text-xs text-zinc-500 md:table-cell">
                      {member.createdByName ?? "—"}
                    </td>
                    <td className="px-4 py-3.5">
                      {canManage && !isSelf && (
                        <div className="flex items-center justify-end gap-3">
                          {(status === "invite_pending" || status === "invite_expired") && (
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() => handleResend(member)}
                              className="flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-800 disabled:opacity-50"
                            >
                              <svg viewBox="0 0 24 24" fill="none" className="h-3.5 w-3.5" aria-hidden="true">
                                <path
                                  d="M4 6h16v12H4V6Zm0 0l8 7 8-7"
                                  stroke="currentColor"
                                  strokeWidth="1.8"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                              </svg>
                              Resend
                            </button>
                          )}
                          {member.accountStatus === "active" ? (
                            <button
                              type="button"
                              onClick={() => setDialog({ kind: "confirm", member, action: "deactivate" })}
                              className="text-xs font-semibold text-red-600 hover:text-red-800"
                            >
                              Deactivate
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setDialog({ kind: "confirm", member, action: "reactivate" })}
                              className="text-xs font-semibold text-green-600 hover:text-green-800"
                            >
                              Reactivate
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {dialog.kind === "invite" && (
        <Modal title="Invite admin" onClose={close} size="sm">
          <InviteForm
            onCancel={close}
            onInvited={(name, url) => {
              setDialog({ kind: "link", name, url });
              router.refresh();
            }}
          />
        </Modal>
      )}

      {dialog.kind === "link" && (
        <Modal title="Invite link ready" onClose={close} size="sm">
          <InviteLink name={dialog.name} url={dialog.url} onDone={close} />
        </Modal>
      )}

      {dialog.kind === "confirm" && (
        <Modal
          title={dialog.action === "deactivate" ? "Deactivate this admin?" : "Reactivate this admin?"}
          onClose={close}
          size="sm"
        >
          <p className="text-sm text-zinc-600">
            {dialog.action === "deactivate"
              ? `${dialog.member.name} will immediately lose access to the admin console, on their very next click, not just at their next sign-in.`
              : `${dialog.member.name} will regain access to the admin console immediately.`}
          </p>
          <div className="mt-5 flex gap-3">
            <Button type="button" variant="ghost" onClick={close} className="flex-1">
              Cancel
            </Button>
            <button
              type="button"
              disabled={isPending}
              onClick={handleConfirmedToggle}
              className={`inline-flex flex-1 items-center justify-center rounded-md px-4 py-2 text-sm font-medium text-white transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                dialog.action === "deactivate" ? "bg-red-600 hover:bg-red-700" : "bg-accent hover:bg-accent-dark"
              }`}
            >
              {isPending ? "Working…" : dialog.action === "deactivate" ? "Yes, deactivate" : "Yes, reactivate"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
