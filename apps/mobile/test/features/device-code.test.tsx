import { expect, mock, test } from "bun:test";
import { field, phone, press, pressable, seedState, session, show, submit, type, words } from "../render";

const defaults = await import("../../src/config");
mock.module("../../src/config", () => ({ ...defaults, LAB: true, APP_NAME: "SylwetkaPro Lab" }));
const { SignInScreen } = await import("../../src/features/auth/SignInScreen");
const { DeviceCodeScreen } = await import("../../src/features/auth/DeviceCodeScreen");

function signedOut() {
  const state = seedState();
  state.me = null;
  state.authConfig = { passwordReset: true };
  return state;
}

const label = "Sign-in code";

async function enter(code: string, answer: typeof session.answer = null) {
  await show(<DeviceCodeScreen />, { state: signedOut() });
  session.answer = answer;
  await type(label, code);
}

test("Lab offers a way in without a camera or password", async () => {
  await show(<SignInScreen />, { state: signedOut() });
  await press("Have a code?");
  expect(phone.opened).toContain("/sign-in/device-code");
});

test.each(["aBcD-eFgH", "ABCDEFGH", " abcd efgh "])("submits a normalized device code from %s", async (code) => {
  await enter(code);
  await press("Sign in");
  expect(session.asked).toEqual([["/sign-in/code", { code: "ABCDEFGH" }]]);
});

test("pasting a code waits for confirmation", async () => {
  await enter("ABCD-EFGH");
  expect(session.asked).toEqual([]);
});

test.each(["123456", "ABCDEFG", "ABCDEFGHJ", "ABCD!EFGH", "ABCD0FGH"])("rejects malformed input %s", async (code) => {
  await enter(code);
  expect(pressable("Sign in")).toBeNull();
});

test("keyboard submission explains when to get a new code", async () => {
  await enter("ABCD-EFGH", () => ({ status: 401, code: "SIGN_IN_CODE_INVALID" }));
  await submit(label);
  expect(words()).toContain("This code expired or was already used.");
});

test("clears a spent code", async () => {
  await enter("ABCD-EFGH", () => ({ status: 401, code: "SIGN_IN_CODE_INVALID" }));
  await press("Sign in");
  expect(field(label).value).toBe("");
});

test("reports the server's waiting time", async () => {
  await enter("ABCD-EFGH", () => ({ status: 429, code: "TOO_MANY_CODE_TRIES", retryIn: 70 }));
  await press("Sign in");
  expect(words()).toContain("Try again in 2 minutes.");
});
