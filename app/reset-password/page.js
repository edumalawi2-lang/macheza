import AuthCard from "@/components/AuthCard";
import { updatePassword } from "@/app/actions";

export default function ResetPasswordPage() {
  return (
    <AuthCard title="Choose a new password" description="Use at least 6 characters." action={updatePassword}>
      <div className="field">
        <label htmlFor="password">New password</label>
        <input id="password" name="password" type="password" minLength={6} required />
      </div>
    </AuthCard>
  );
}
