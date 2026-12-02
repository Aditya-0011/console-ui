/**
 * Runtime-validated environment. Missing or malformed values are collected
 * in ENV_ERRORS so main.tsx can show a configuration screen.
 */
import { checkEnv } from "../../env.config";

const { values, errors } = checkEnv(import.meta.env);

export const APP_NAME = "Console";

export const API_URLS = {
  auth: values.VITE_AUTH_API_URL,
  tools: values.VITE_TOOLS_API_URL,
} as const;

export type ServiceList = keyof typeof API_URLS;

/** Console hosts the login page itself, so there is no external login URL. */
export const LOGIN_URL: string | null = null;

export const ENV_ERRORS: readonly string[] = errors;
