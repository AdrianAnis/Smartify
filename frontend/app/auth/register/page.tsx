import { RegisterForm } from "@/components/auth/RegisterForm";
import { getSafeRedirect } from "@/lib/auth/safe-redirect";

export default async function RegisterPage(props: PageProps<"/auth/register">) {
  const { redirect } = await props.searchParams;
  return <RegisterForm redirectTo={typeof redirect === "string" ? getSafeRedirect(redirect) : null} initialPeran={null} />;
}
