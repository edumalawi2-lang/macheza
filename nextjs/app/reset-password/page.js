import AuthCard from "@/components/AuthCard";
import { updatePassword } from "@/app/actions";
export default async function ResetPasswordPage({searchParams}){const{error}=await searchParams;return <AuthCard title="Choose a new password" description="Use at least 6 characters." action={updatePassword} error={error}><div className="field"><label htmlFor="password">New password</label><input id="password" name="password" type="password" minLength={6} required/></div></AuthCard>}
