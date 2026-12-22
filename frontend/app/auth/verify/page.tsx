import VerifyForm from "./VerifyForm";
import { getSafeRedirect } from "@/lib/auth/safe-redirect";

export default async function VerifyPage(props: PageProps<"/auth/verify">) {
  const { email, redirect } = await props.searchParams;
  const loginHref = typeof redirect === "string"
    ? `/auth/login?redirect=${encodeURIComponent(getSafeRedirect(redirect))}`
    : "/auth/login";
  return <VerifyForm emailParam={typeof email === "string" ? email : ""} loginHref={loginHref} />;
}
