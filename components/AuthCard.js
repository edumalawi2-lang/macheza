"use client";

import Link from "next/link";

export default function AuthCard({ title, description, action, children, footer }) {
  return (
    <main className="auth-page">
      <section className="auth-card">
        <Link className="brand" href="/">MUDZI</Link>
        <h1>{title}</h1>
        <p>{description}</p>
        <form className="auth-form" action={action}>
          {children}
          <button className="btn" type="submit">{title}</button>
        </form>
        {footer}
      </section>
    </main>
  );
}
