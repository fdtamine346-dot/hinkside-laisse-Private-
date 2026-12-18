import { cookies } from "next/headers";
import { enabled, prefix, member } from "@/lib/account";
import { Login } from "./Login";
export const metadata = {
  title: "Connexion",
  robots: { index: false, follow: false },
};
export default async function LoginPage() {
  const logged = !!(enabled && (await member()));
  return (
    <Login
      enabled={enabled}
      logged={logged}
      renew={!logged && enabled && (await cookies()).has(prefix + "refresh")}
    />
  );
}
