
export const base = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
export const key =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
export const enabled = !!(base && key);
export const prefix =
  process.env.NODE_ENV === "production" ? "__Host-thinkside-" : "thinkside-";
export async function auth(
  path: string,
  body?: Record<string, string>,
  token?: string,
  method = body ? "POST" : "GET",
) {
  if (!enabled || !base?.startsWith("https://") || !key) return null;
  try {
    const res = await fetch(base + "/auth/v1/" + path, {
      cache: "no-store",
      redirect: "error",
      method,
      signal: AbortSignal.timeout(9000),
      headers: {
        apikey: key,
        "Content-Type": "application/json",
        ...(token ? { Authorization: "Bearer " + token } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) return null;
    return res.status === 204 ? {} : await res.json();
  } catch {
    return null;
  }
}
