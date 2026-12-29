import { useArtifacts } from "@agenteschat/client";
import { useTranslation } from "react-i18next";
import { ListRow, SkeletonList } from "@/ui";
import { FileThumb } from "../files/FileThumb";
import { useOpenFile } from "../files/open";
import { LoadFailed, NoneHere } from "../shared/FirstUse";
import { useNextPage, useOrgId, usePullRefresh } from "../shared/hooks";
import { PaperScreen } from "../shared/PaperScreen";

export function ConversationFiles({ channelId }: { channelId: string }) {
  const { t } = useTranslation();
  const files = useArtifacts(useOrgId(), { channelId, counts: false });
  const shown = files.artifacts?.filter((f) => f.inDrive !== false) ?? [];
  const open = useOpenFile();
  const pull = usePullRefresh(files.refetch);
  const more = useNextPage(files);
  return (
    <PaperScreen
      title={t("drive.files")}
      pull={pull}
      {...(files.hasNextPage && !more.asking ? { grows: { of: channelId + shown.length, more: more.ask } } : {})}
    >
      {files.isPending ? (
        <SkeletonList rows={5} />
      ) : files.isError && !files.data ? (
        <LoadFailed error={files.error} onRetry={() => void files.refetch()} size="page" />
      ) : shown.length === 0 ? (
        <NoneHere title={t("codeSessions.files.empty")} />
      ) : (
        shown.map((file) => (
          <ListRow
            key={file.id}
            title={file.title}
            leading={<FileThumb artifact={file} size={40} radius={8} />}
            accessibilityRole="button"
            chevron
            onPress={() => void open(file, shown)}
          />
        ))
      )}
    </PaperScreen>
  );
}
