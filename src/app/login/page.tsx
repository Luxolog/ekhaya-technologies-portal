import LoginForm from "./login-form";

export default function LoginPage() {
  return <main style={{maxWidth:440,margin:"12vh auto",padding:28,border:"1px solid #1d3448",borderRadius:18,background:"#0b1b2a"}}>
    <p style={{color:"#43d6c5",letterSpacing:".16em",fontSize:11}}>EKHAYA TECHNOLOGIES</p>
    <h1 style={{color:"#f5f8fb",fontSize:30,margin:"12px 0 8px"}}>Owner sign in</h1>
    <p style={{color:"#8da4bb",lineHeight:1.6}}>Sign in to the central owner control centre.</p>
    <LoginForm/>
  </main>;
}
