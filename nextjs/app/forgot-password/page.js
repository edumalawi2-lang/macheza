import AuthCard from "@/components/AuthCard";
import { requestPasswordReset } from "@/app/actions";
export default async function ForgotPasswordPage({searchParams}){const{error}=await searchParams;return <AuthCard title="Reset password" description="We will email you a secure reset link." action={requestPasswordReset} error={error}><div className="field"><label htmlFor="email">Email</label><input id="email" name="email" type="email" required/></div></AuthCard>}
