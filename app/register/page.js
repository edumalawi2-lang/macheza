import Link from "next/link";
import AuthCard from "@/components/AuthCard";
import PasswordField from "@/components/PasswordField";
import { signUp } from "@/app/actions";

export default function RegisterPage() {
  return (
    <AuthCard
      title="Create account"
      description="Start a new MUDZI account."
      action={signUp}
      footer={<div className="auth-links"><Link href="/login">Already have an account?</Link></div>}
    >
      <div className="field"><label htmlFor="username">Username</label><input id="username" name="username" pattern="[A-Za-z0-9_]{3,32}" required /></div>
      <div className="field"><label htmlFor="email">Email <span className="optional-label">(optional)</span></label><input id="email" name="email" type="email" autoComplete="email" /></div>
      <PasswordField autoComplete="new-password" />
    </AuthCard>
  );
}
