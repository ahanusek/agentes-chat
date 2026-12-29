import { useLocalSearchParams } from "expo-router";
import { isSafeId } from "@/features/shared/logic";
import { ConversationFiles } from "@/features/workspace/ConversationFiles";

export default function ConversationFilesRoute() {
  const { channel } = useLocalSearchParams<{ channel?: string }>();
  return isSafeId(channel) ? <ConversationFiles channelId={channel} /> : null;
}
