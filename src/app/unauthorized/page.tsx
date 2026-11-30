export default function UnauthorizedPage() {
  return <main style={{maxWidth:560,margin:"15vh auto",padding:24}}>
    <h1>Access not authorised</h1>
    <p>Your account does not have active owner access to this portal.</p>
    <a href="/login">Return to sign in</a>
  </main>;
}
