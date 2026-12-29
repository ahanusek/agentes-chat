import type { Issue } from "@agenteschat/client";
import { progress } from "@agenteschat/client/lib/task-tree";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";
import { Icon, Pressable, Text } from "@/ui";
import { router } from "@/ui/navigation";
import { SPACE } from "@/ui/rhythm";
import { taskTitleText } from "../issues/logic";
import { useColors } from "../shared/hooks";

export function TaskFamily({ issue }: { issue: Issue }) {
  const { t } = useTranslation();
  const c = useColors();
  const [expanded, setExpanded] = useState(true);
  const items = issue.subIssues;
  if (!items?.length) return null;
  const { done, total } = progress(items);
  return (
    <View style={[styles.family, { borderLeftColor: c.line2 }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        style={styles.row}
        onPress={() => setExpanded(!expanded)}
      >
        <Icon name={expanded ? "chev" : "right"} size={14} color={c.muted} />
        <Text variant="footnote" tone="muted">
          {t("issues.subtasks")}
        </Text>
        <View style={[styles.track, { backgroundColor: c.line2 }]}>
          <View style={[styles.fill, { backgroundColor: c.ok, width: `${total ? (100 * done) / total : 0}%` }]} />
        </View>
        <Text variant="footnote" tone="ink2">
          {done}/{total}
        </Text>
      </Pressable>
      {expanded &&
        items.map((child) => {
          const finished = child.status === "done";
          const title = taskTitleText(child.title);
          return (
            <Pressable
              key={child.id}
              style={styles.row}
              accessibilityRole="button"
              accessibilityLabel={`${title}, ${t(`issues.status.${child.status}`)}`}
              onPress={() => router.push(`/issues/${child.number}`)}
            >
              <Icon
                name={finished ? "checkc" : child.status === "in_progress" ? "issue" : "circle"}
                size={16}
                color={finished ? c.ok : child.status === "in_progress" ? c.warn : c.muted}
              />
              <Text
                variant="subhead"
                tone={finished ? "muted" : "ink2"}
                numberOfLines={2}
                style={{ flex: 1, textDecorationLine: finished ? "line-through" : "none" }}
              >
                {title}
              </Text>
            </Pressable>
          );
        })}
    </View>
  );
}

const styles = StyleSheet.create({
  family: {
    marginLeft: SPACE[6],
    marginRight: SPACE[4],
    paddingLeft: SPACE[3],
    borderLeftWidth: StyleSheet.hairlineWidth,
    marginBottom: SPACE[3],
  },
  row: { flexDirection: "row", alignItems: "center", minHeight: 44, gap: SPACE[2] },
  track: { height: 4, flex: 1, borderRadius: 2, overflow: "hidden" },
  fill: { height: 4, borderRadius: 2 },
});
