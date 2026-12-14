import { createClient } from "@supabase/supabase-js";
// Publishable key: designed to be public. Private data is protected by Auth + database/Storage RLS.
const AUTH_TIMEOUT_MS = 20_000;
const STORAGE_TIMEOUT_MS = 120_000;

export function fetchWithTimeout(
  input: RequestInfo | URL,
  init: RequestInit | undefined,
  timeoutMs: number,
  fetcher: typeof fetch = fetch,
): Promise<Response> {
  const controller = new AbortController();
  const upstream = init?.signal;
  const onAbort = () => controller.abort(upstream?.reason);
  if (upstream) {
    if (upstream.aborted) controller.abort(upstream.reason);
    else upstream.addEventListener("abort", onAbort, { once: true });
  }
  const timer = setTimeout(() => {
    controller.abort(new DOMException("Tempo limite excedido.", "TimeoutError"));
  }, timeoutMs);
  return fetcher(input, { ...init, signal: controller.signal }).finally(() => {
    clearTimeout(timer);
    upstream?.removeEventListener("abort", onAbort);
  });
}

const requestTimeoutFor = (input: RequestInfo | URL) => {
  const url = input instanceof Request ? input.url : String(input);
  return /\/auth\/v1\//.test(url) ? AUTH_TIMEOUT_MS : STORAGE_TIMEOUT_MS;
};

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL ||
    "https://qyzelexnjoquhrlcelvz.supabase.co",
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    "sb_publishable_nmcr3oTT40jamGIeP9Vgvw_RP4CaNEB",
  {
    global: {
      fetch: (input, init) =>
        fetchWithTimeout(input, init, requestTimeoutFor(input)),
    },
    auth: {
      flowType: "pkce",
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true,
      storageKey: "lastchart-auth:v1",
    },
  },
);
// A signup code confirms the email without opening the main app session.
export const verificationClient = () => createClient(
  import.meta.env.VITE_SUPABASE_URL || "https://qyzelexnjoquhrlcelvz.supabase.co",
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || "sb_publishable_nmcr3oTT40jamGIeP9Vgvw_RP4CaNEB",
  { auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:"lastchart-verification-only"},global:{fetch:(input,init)=>fetchWithTimeout(input,init,AUTH_TIMEOUT_MS)} },
);
export const authRedirect = () => `${location.origin}/?account=callback`;
export function isNetworkAuthError(error: unknown): boolean {
  if (!error) return false;
  if (error instanceof TypeError) return true;
  const err = error as { name?: string; status?: number; message?: string };
  if (err.name === "AuthRetryableFetchError" || err.name === "TimeoutError" || err.name === "AbortError") return true;
  if (err.status === 0) return true;
  return typeof err.message === "string" && /failed to fetch|networkerror|load failed|tempo limite|err_name_not_resolved/i.test(err.message);
}
export function accountError(error: unknown): string {
  const code = (error as { code?: string })?.code;
  const known: Record<string, string> = {
    invalid_credentials: "E-mail ou senha incorretos.",
    email_not_confirmed:
      "Confirme seu e-mail antes de entrar. Confira também o spam.",
    user_already_exists:
      "Esse e-mail já tem conta. Entre ou recupere sua senha.",
    weak_password: "Escolha uma senha com pelo menos 12 caracteres.",
    over_email_send_rate_limit:
      "Muitos pedidos de e-mail. Aguarde um pouco antes de tentar novamente.",
    signup_disabled: "Novos cadastros estão temporariamente indisponíveis.",
    same_password: "Escolha uma senha diferente da anterior.",
    session_not_found: "Sua sessão expirou. Entre novamente.",
    otp_expired: "Esse link expirou. Solicite um novo e-mail.",
  };
  return (
    known[code ?? ""] ||
    (isNetworkAuthError(error)
      ? "Não foi possível conectar ao servidor de login. Verifique sua internet ou tente novamente em instantes."
      : "Não foi possível concluir. Tente novamente em instantes.")
  );
}
