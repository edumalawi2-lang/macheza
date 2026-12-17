import AuthCard from "@/components/AuthCard";
import { requestPasswordReset } from "@/app/actions";

export default function ForgotPasswordPage() {
  return (
    <AuthCard title="Reset password" description="We will email you a secure reset link." action={requestPasswordReset}>
      <div className="field">
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" required />
      </div>
    </AuthCard>
  );
}
