import { cookies } from "next/headers";
import { auth, prefix } from "./auth-service";
export { auth, prefix, enabled } from "./auth-service";
export async function member() {
  const token = (await cookies()).get(prefix + "access")?.value;
  if (!token) return null;
  const user = await auth("user", undefined, token);
  return user?.id && user.email_confirmed_at && !user.is_anonymous
    ? (user.id as string)
    : null;
}
