import { useNotificationCount } from "@agenteschat/client";
import { useTranslation } from "react-i18next";
import { Image, StyleSheet, View } from "react-native";
import { Icon, type IconName, PAGE_X, Pressable, Text } from "@/ui";
import { LAB_MARK } from "@/ui/lab";
import { router } from "@/ui/navigation";
import { SPACE } from "@/ui/rhythm";
import { useColors, useOrgId } from "../shared/hooks";

export const TAB_HEIGHT = 46;

export function WorkspaceLinks() {
  const { t } = useTranslation();
  const c = useColors();
  const counts = useNotificationCount(useOrgId()).data;
  const items = [
    { icon: "inbox", label: t("issues.inboxShort"), path: "/inbox", count: counts?.waiting || counts?.unread },
    { icon: "checkc", label: t("issues.myTasks"), path: "/issues?scope=mine" },
    { icon: "list", label: t("issues.projectTasks"), path: "/issues" },
  ] as const;
  return (
    <View style={[styles.links, { borderColor: c.line }]}>
      {items.map((item) => (
        <Pressable
          key={item.path}
          accessibilityRole="button"
          onPress={() => router.push(item.path)}
          style={({ pressed }) => [styles.link, { backgroundColor: pressed ? c.rowLit : c.bg }]}
        >
          <Icon name={item.icon} size={20} color={c.agent} />
          <Text variant="callout" style={styles.label}>
            {item.label}
          </Text>
          {"count" in item && item.count ? (
            <Text variant="footnote" tone="muted">
              {item.count}
            </Text>
          ) : null}
          <Icon name="right" size={14} color={c.muted} />
        </Pressable>
      ))}
    </View>
  );
}

export function LabHeading({ name }: { name: string }) {
  return (
    <View style={styles.title}>
      <Image source={LAB_MARK} style={styles.mark} />
      <Text variant="title2" numberOfLines={1} style={styles.label}>
        {name}
      </Text>
    </View>
  );
}

export function ConversationTabs({ channelId, top }: { channelId: string; top: number }) {
  const { t } = useTranslation();
  const c = useColors();
  const tabs: { icon: IconName; label: string; path?: string }[] = [
    { icon: "chat", label: t("issues.conversation.button") },
    { icon: "checkc", label: t("issues.title"), path: "/issues" },
    { icon: "file", label: t("drive.files"), path: `/conversation-files?channel=${encodeURIComponent(channelId)}` },
  ];
  return (
    <View style={[styles.tabs, { top, backgroundColor: c.bg, borderColor: c.line }]}>
      {tabs.map(({ icon, label, path }) => (
        <Pressable
          key={icon}
          accessibilityRole="tab"
          accessibilityState={{ selected: !path }}
          onPress={() => path && router.push(path)}
          style={[styles.tab, { borderBottomColor: path ? "transparent" : c.agent }]}
        >
          <Icon name={icon} size={16} color={path ? c.muted : c.agent} />
          <Text variant="subhead" tone={path ? "muted" : "ink"} numberOfLines={1} adjustsFontSizeToFit>
            {label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  links: { marginHorizontal: PAGE_X, borderBottomWidth: StyleSheet.hairlineWidth, paddingBottom: SPACE[3] },
  link: {
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
    gap: SPACE[3],
    borderRadius: 10,
    paddingHorizontal: SPACE[2],
  },
  label: { flex: 1, fontWeight: "600" },
  title: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACE[3],
    marginHorizontal: PAGE_X,
    marginVertical: SPACE[3],
  },
  mark: { width: 34, height: 34, borderRadius: 9 },
  tabs: {
    position: "absolute",
    left: 0,
    right: 0,
    zIndex: 3,
    flexDirection: "row",
    height: TAB_HEIGHT,
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: SPACE[3],
  },
  tab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: SPACE[1],
    borderBottomWidth: 2,
  },
});
