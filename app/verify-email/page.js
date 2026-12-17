import Link from "next/link";
import PageCard from "@/components/PageCard";

export default function VerifyEmailPage() {
  return (
    <PageCard title="Check your email" description="Open the verification link in your inbox to activate your account.">
      <Link className="btn" href="/login">Go to login</Link>
    </PageCard>
  );
}
