export default function Preview({ svg, error }) {
  return (
    <section className="preview">
      {error && <pre className="error">{error}</pre>}
      {svg ? <div dangerouslySetInnerHTML={{ __html: svg }} /> : <p>Loading Typst…</p>}
    </section>
  )
}
