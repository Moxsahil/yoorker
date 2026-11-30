export default function VenueNotFound() {
  return (
    <main className="venue">
      <div className="notfound card">
        <h1 className="vt">This venue isn’t on Yoorker</h1>
        <p className="muted">The link may be old, or the venue has stopped taking bookings.</p>
        <a className="btn" href="/">
          Go to Yoorker
        </a>
      </div>
    </main>
  );
}
