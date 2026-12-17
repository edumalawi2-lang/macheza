import PageCard from "@/components/PageCard";

export default function LegalPage() {
  return (
    <PageCard title="Terms and privacy" description="MUDZI is designed to keep conversations private and data access authorised.">
      <h2>Terms</h2><p>Use MUDZI respectfully and do not upload unlawful or harmful content.</p>
      <h2>Privacy</h2><p>Authentication, profile data and private conversations are protected by Supabase Row Level Security.</p>
    </PageCard>
  );
}
