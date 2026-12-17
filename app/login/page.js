import Link from "next/link";
import AuthCard from "@/components/AuthCard";
import { signIn } from "@/app/actions";

export default function LoginPage() {
  return (
    <AuthCard
      title="Log in"
      description="Welcome back to MUDZI."
      action={signIn}
      footer={
        <div className="auth-links">
          <Link href="/register">Create account</Link>
        </div>
      }
    >
      <div className="field">
        <label htmlFor="username">Username</label>
        <input id="username" name="username" autoComplete="username" pattern="[A-Za-z0-9_]{3,32}" required />
      </div>
      <div className="field">
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" minLength={6} required />
      </div>
    </AuthCard>
  );
}
