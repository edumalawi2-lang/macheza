export default function PageCard({ title, description, children }) {
  return (
    <main className="page">
      <section className="page-card">
        <h1>{title}</h1>
        {description && <p>{description}</p>}
        {children}
      </section>
    </main>
  );
}
