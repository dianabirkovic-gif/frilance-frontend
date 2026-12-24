import { useCallback, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { loadErrorReason } from "../../i18n/apiErrorMessage";
import type { AccessMatrix } from "../../api/auth";
import {
  updateTeamMemberNorm,
  type InviteTeamMemberPayload,
  type TeamMember,
} from "../../api/team";
import { PlusIcon } from "../../atoms/icons/icons";
import { useAuth } from "../../hooks/useAuth";
import { interpolate } from "../../i18n/interpolate";
import { useLocale } from "../../i18n/useLocale";
import { EditMemberAccessDrawer } from "../../organisms/EditMemberAccessDrawer/EditMemberAccessDrawer";
import { ConfirmationDialog } from "../../organisms/ConfirmationDialog/ConfirmationDialog";
import { InviteTeamMemberDrawer } from "../../organisms/InviteTeamMemberDrawer/InviteTeamMemberDrawer";
import { TeamTable } from "../../organisms/TeamTable/TeamTable";
import { usePageFab } from "../../templates/AppShell/PageFabContext";
import { usePageHeader } from "../../templates/AppShell/PageHeaderContext";
import styles from "./TeamPage.module.css";
import { useDeactivateTeamMember, useReactivateTeamMember } from "./useDeactivateTeamMember";
import { useInviteTeamMember } from "./useInviteTeamMember";
import { useRevokeTeamMember } from "./useRevokeTeamMember";
import { useTeam } from "./useTeam";
import { useUpdateMemberAccess } from "./useUpdateMemberAccess";

export function TeamPage() {
  const { data, isLoading, isError, error, refetch } = useTeam();
  const { t } = useLocale();
  const { user } = useAuth();
  const canManageTeam = user?.role === "OWNER";
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [accessTarget, setAccessTarget] = useState<TeamMember | null>(null);
  const inviteTeamMember = useInviteTeamMember();
  const revokeTeamMember = useRevokeTeamMember();
  const updateMemberAccess = useUpdateMemberAccess();
  const deactivateMember = useDeactivateTeamMember();
  const reactivateMember = useReactivateTeamMember();
  const [removeTarget, setRemoveTarget] = useState<TeamMember | null>(null);
  const [replacementId, setReplacementId] = useState("");
  const [notice, setNotice] = useState<{ text: string; error: boolean } | null>(null);

  // Removed people stay on the roster (so access can be given back) but after everyone else,
  // and they don't count as the team.
  const members = data
    ? [
        ...data.filter((member) => member.status !== "DEACTIVATED"),
        ...data.filter((member) => member.status === "DEACTIVATED"),
      ]
    : [];
  const teamSize = members.filter((member) => member.status !== "DEACTIVATED").length;
  const replacements = members.filter(
    (member) =>
      member.status === "ACTIVE" && member.role !== "OWNER" && member.id !== removeTarget?.id,
  );

  usePageHeader({
    title: t.teamPage.title,
    subtitle: data ? interpolate(t.teamPage.subtitleTemplate, { count: teamSize }) : "",
  });

  function askRemove(member: TeamMember) {
    setNotice(null);
    setReplacementId("");
    setRemoveTarget(member);
  }

  async function confirmRemove() {
    if (!removeTarget) return;
    const name = removeTarget.fullName;
    try {
      const result = await deactivateMember.mutateAsync({
        id: removeTarget.id,
        replacementUserId: replacementId || null,
      });
      const parts = [interpolate(t.teamPage.removedTemplate, { name })];
      if (result.clientCount > 0) {
        parts.push(
          result.replacementName
            ? interpolate(t.teamPage.handedOverTemplate, {
                count: result.clientCount,
                replacement: result.replacementName,
              })
            : interpolate(t.teamPage.unassignedTemplate, { count: result.clientCount }),
        );
      }
      setNotice({ text: parts.join(" "), error: false });
    } catch {
      setNotice({ text: t.teamPage.removeError, error: true });
    } finally {
      setRemoveTarget(null);
    }
  }

  async function handleReactivate(member: TeamMember) {
    setNotice(null);
    try {
      await reactivateMember.mutateAsync(member.id);
      setNotice({
        text: interpolate(t.teamPage.reactivatedTemplate, { name: member.fullName }),
        error: false,
      });
    } catch {
      setNotice({ text: t.teamPage.reactivateError, error: true });
    }
  }

  const openInvite = useCallback(() => setIsInviteOpen(true), []);
  usePageFab(canManageTeam ? { label: t.teamPage.inviteButton, onClick: openInvite } : null);

  function handleInvite(payload: InviteTeamMemberPayload) {
    return inviteTeamMember.mutateAsync(payload);
  }

  const queryClient = useQueryClient();
  async function saveNorm(member: TeamMember, norm: number | null) {
    await updateTeamMemberNorm(member.id, norm);
    await queryClient.invalidateQueries({ queryKey: ["team"] });
    await queryClient.invalidateQueries({ queryKey: ["dashboard"] });
  }

  function handleUpdateAccess(id: string, access: AccessMatrix) {
    return updateMemberAccess.mutateAsync({ id, access });
  }

  if (isLoading) {
    return <div className={styles.state}>{t.teamPage.loading}</div>;
  }

  if (isError || !data) {
    return (
      <div className={styles.state}>
        <p>
          {t.teamPage.loadErrorPrefix}
          {loadErrorReason(error, t)}
        </p>
        <button type="button" onClick={() => refetch()} className={styles.retry}>
          {t.teamPage.retry}
        </button>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      {canManageTeam && (
        <div className={styles.headerRow}>
          <div className={styles.spacer} />
          <button type="button" className={styles.inviteBtn} onClick={openInvite}>
            <PlusIcon width={15} height={15} />
            {t.teamPage.inviteButton}
          </button>
        </div>
      )}

      {notice && (
        <p
          className={notice.error ? `${styles.notice} ${styles.noticeError}` : styles.notice}
          role="status"
        >
          {notice.text}
        </p>
      )}

      <TeamTable
        members={members}
        canManageTeam={canManageTeam}
        onRevoke={(id) => revokeTeamMember.mutateAsync(id)}
        onEditAccess={setAccessTarget}
        revokingId={revokeTeamMember.isPending ? revokeTeamMember.variables : null}
        onRemove={canManageTeam ? askRemove : undefined}
        onReactivate={canManageTeam ? handleReactivate : undefined}
        reactivatingId={reactivateMember.isPending ? reactivateMember.variables : null}
        onNormChange={canManageTeam ? saveNorm : undefined}
      />

      {canManageTeam && (
        <>
          <InviteTeamMemberDrawer
            open={isInviteOpen}
            isSubmitting={inviteTeamMember.isPending}
            onSubmit={handleInvite}
            onClose={() => setIsInviteOpen(false)}
          />

          <ConfirmationDialog
            open={removeTarget !== null}
            title={t.teamPage.removeTitle}
            tone="danger"
            confirmLabel={t.teamPage.removeConfirm}
            isConfirming={deactivateMember.isPending}
            onConfirm={confirmRemove}
            onCancel={() => setRemoveTarget(null)}
            message={
              removeTarget ? (
                <div className={styles.removeBody}>
                  <p>
                    {interpolate(t.teamPage.removeMessageTemplate, { name: removeTarget.fullName })}
                  </p>
                  {removeTarget.clientCount > 0 || replacements.length > 0 ? (
                    <label className={styles.removeField}>
                      <span>{t.teamPage.replacementLabel}</span>
                      <select
                        value={replacementId}
                        onChange={(event) => setReplacementId(event.target.value)}
                      >
                        <option value="">{t.teamPage.replacementNone}</option>
                        {replacements.map((member) => (
                          <option key={member.id} value={member.id}>
                            {member.fullName}
                          </option>
                        ))}
                      </select>
                    </label>
                  ) : null}
                </div>
              ) : (
                ""
              )
            }
          />

          <EditMemberAccessDrawer
            member={accessTarget}
            isSubmitting={updateMemberAccess.isPending}
            onSubmit={handleUpdateAccess}
            onClose={() => setAccessTarget(null)}
          />
        </>
      )}
    </div>
  );
}
