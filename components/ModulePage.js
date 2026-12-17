import AppNav from "@/components/AppNav";

export default function ModulePage({ active, title, description, children, className = "" }) {
  return (
    <main className="app-shell">
      <AppNav active={active} />
      <section className="page" style={{ gridColumn: "2 / 4" }}>
        <div className={`page-card ${className}`}>
          <h1>{title}</h1>
          {description && <p>{description}</p>}
          {children}
        </div>
      </section>
    </main>
  );
}
