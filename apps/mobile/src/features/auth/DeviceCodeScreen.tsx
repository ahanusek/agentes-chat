import { networkThrow, signInCodeErrorText } from "@agenteschat/client/lib/errors";
import { normalizeUserCode } from "@agenteschat/client/lib/machines";
import { SIGN_IN_CODE_LENGTH, serverHost } from "@agenteschat/client/lib/server";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Image, View } from "react-native";
import { authClient } from "@/lib/auth";
import { useServer } from "@/lib/server";
import { AuthField } from "@/ui/auth/AuthField";
import { AuthScaffold } from "@/ui/auth/AuthScaffold";
import { Button } from "@/ui/Button";
import { haptics } from "@/ui/haptics";
import { LAB_ACCENT, LAB_INK, LAB_MARK } from "@/ui/lab";
import { refusalOf } from "./human-check";
import { ErrorLine } from "./invite-parts";

export function DeviceCodeScreen() {
  const { t } = useTranslation();
  const server = useServer();
  const [raw, setRaw] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const inFlight = useRef(false);
  const code = normalizeUserCode(raw);
  const ready = code.length === SIGN_IN_CODE_LENGTH && raw.toUpperCase().replace(/[\s-]/g, "") === code;

  async function submit() {
    if (!ready || inFlight.current) return;
    inFlight.current = true;
    setPending(true);
    setError(null);
    try {
      const refused = refusalOf(await authClient().$fetch("/sign-in/code", { method: "POST", body: { code } }));
      if (refused) {
        haptics.warning();
        setError(signInCodeErrorText(t, { ...refused, message: "" }));
        if (refused.status === 401) setRaw("");
        return;
      }
      setRaw("");
      haptics.success();
    } catch (cause) {
      setError(t(networkThrow(cause) ? "mobile.auth.errors.network" : "mobile.auth.errors.generic"));
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  }

  return (
    <AuthScaffold
      title={t("auth.code.title")}
      subtitle={t("auth.code.lead")}
      progress={serverHost(server)}
      scene={<View />}
      hero={<Image source={LAB_MARK} style={{ width: 64, height: 64, borderRadius: 15 }} />}
      sky="low"
    >
      <AuthField
        code
        autoFocus
        autoCapitalize="characters"
        autoCorrect={false}
        spellCheck={false}
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        keyboardType="ascii-capable"
        placeholder={t("auth.code.label")}
        accessibilityLabel={t("auth.code.label")}
        value={raw}
        onChangeText={(text) => {
          setRaw(text);
          setError(null);
        }}
        editable={!pending}
        returnKeyType="go"
        onSubmitEditing={submit}
      />
      <ErrorLine error={error} />
      <Button
        variant="primary"
        wide
        tint={LAB_ACCENT}
        tintInk={LAB_INK}
        disabled={!ready}
        loading={pending}
        label={t("auth.signIn")}
        onPress={submit}
      />
    </AuthScaffold>
  );
}
