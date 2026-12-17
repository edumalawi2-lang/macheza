import Link from "next/link";

export default function Home() {
  return (
    <main className="landing">
      <section className="landing-card">
        <span className="brand">MUDZI</span>
        <div className="hero">
          <h1>Good conversations bring us <span>closer.</span></h1>
          <p>Private chats, groups, friends, stories and shared moments in one welcoming place.</p>
        </div>
        <div className="actions">
          <Link className="btn" href="/register">Create account</Link>
          <Link className="btn secondary" href="/login">Log in</Link>
        </div>
      </section>
    </main>
  );
}
