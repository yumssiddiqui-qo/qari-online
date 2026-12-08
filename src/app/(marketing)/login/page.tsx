import { Badge } from "@/components/ui/badge";
import { LoginForm } from "@/components/auth/login-form";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Log In | Qari Online",
  description: "Sign in to your Qari Online student, parent, teacher, or admin portal.",
  path: "/login",
});

export default function LoginPage() {
  return (
    <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="text-center space-y-2 mb-8">
        <Badge variant="green">Secure Sign In</Badge>
        <h1 className="text-3xl font-extrabold text-[var(--primary-dark)]">
          Welcome Back to Qari Online
        </h1>
      </div>
      <LoginForm />
    </section>
  );
}
