"use client";
import Link from "next/link";
export default function AuthCard({ title, description, action, children, footer, error }) {
  return <main className="auth-page"><section className="auth-card"><Link className="brand" href="/">MUDZI</Link><h1>{title}</h1><p>{description}</p>{error&&<div className="auth-error" role="alert">{error}</div>}<form className="auth-form" action={action}>{children}<button className="btn" type="submit">{title}</button></form>{footer}</section></main>;
}
