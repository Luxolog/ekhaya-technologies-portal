"use client";

import { useRouter } from "next/navigation";
import type { CSSProperties } from "react";
import { useState, useTransition } from "react";

type ModuleItem = { moduleKey: string; name: string; enabled: boolean };
type Props = { workspaceId: string; modules: ModuleItem[] };

const products = [
  { key: "ekhaya_hub", label: "Ekhaya Hub" },
  { key: "ekhaya_pos", label: "Ekhaya POS" },
  { key: "ekhaya_elevate", label: "Ekhaya Elevate" },
  { key: "price_checker", label: "Ekhaya Price Checker" },
];

export default function WorkspaceManagement({ workspaceId, modules }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("staff");
  const [status, setStatus] = useState("invited");
  const [productKey, setProductKey] = useState("ekhaya_hub");
  const [tenantRef, setTenantRef] = useState("");
  const [workspaceRef, setWorkspaceRef] = useState("");

  async function submitAction(body: Record<string, unknown>) {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`/api/owner/workspaces/${workspaceId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error ?? "Workspace action failed.");
      setMessage("Workspace updated successfully.");
      startTransition(() => router.refresh());
      return true;
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Workspace action failed.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  return <section className="panel" style={{marginTop:20,padding:20}}>
    <h2 style={{fontSize:20}}>Workspace management</h2>
    <p style={{color:"#8da4bb"}}>Manage enabled modules, workspace staff and product connections. Every successful change is recorded in the owner audit log.</p>
    {message ? <p role="status" className="notice">{message}</p> : null}
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(250px,1fr))",gap:16}}>
      <article className="panel" style={{padding:16}}>
        <h3>Modules</h3>
        {modules.map((item) => <div key={item.moduleKey} style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,padding:"8px 0",borderBottom:"1px solid #294257"}}>
          <span>{item.name}</span>
          <button type="button" disabled={busy || pending} onClick={() => submitAction({action:"set_module",moduleKey:item.moduleKey,enabled:!item.enabled})}
            style={actionButton}>{item.enabled ? "Disable" : "Enable"}</button>
        </div>)}
      </article>
      <article className="panel" style={{padding:16}}>
        <h3>Add or update a member</h3>
        <label style={fieldLabel}>Email</label>
        <input type="email" value={email} onChange={(event)=>setEmail(event.target.value)} placeholder="staff@example.com" style={fieldInput}/>
        <label style={fieldLabel}>Role</label>
        <select value={role} onChange={(event)=>setRole(event.target.value)} style={fieldInput}>
          {["admin","manager","staff","cashier","viewer"].map(value=><option key={value} value={value}>{value}</option>)}
        </select>
        <label style={fieldLabel}>Membership status</label>
        <select value={status} onChange={(event)=>setStatus(event.target.value)} style={fieldInput}>
          {["invited","active","disabled"].map(value=><option key={value} value={value}>{value}</option>)}
        </select>
        <p style={{fontSize:12,color:"#8da4bb"}}>This records membership only. It does not send an invitation email or create a login account.</p>
        <button type="button" disabled={busy || pending || !email.trim()} onClick={async()=>{if(await submitAction({action:"set_member",email,role,status})) setEmail("");}} style={actionButton}>Save member</button>
      </article>
      <article className="panel" style={{padding:16}}>
        <h3>Register product connection</h3>
        <label style={fieldLabel}>Product</label>
        <select value={productKey} onChange={(event)=>setProductKey(event.target.value)} style={fieldInput}>
          {products.map(item=><option key={item.key} value={item.key}>{item.label}</option>)}
        </select>
        <label style={fieldLabel}>External tenant reference</label>
        <input value={tenantRef} onChange={(event)=>setTenantRef(event.target.value)} placeholder="Optional tenant ID" style={fieldInput}/>
        <label style={fieldLabel}>External workspace reference</label>
        <input value={workspaceRef} onChange={(event)=>setWorkspaceRef(event.target.value)} placeholder="Optional workspace ID" style={fieldInput}/>
        <p style={{fontSize:12,color:"#8da4bb"}}>New and updated connections remain pending until separately verified. This does not connect to or modify a product database.</p>
        <button type="button" disabled={busy || pending} onClick={async()=>{if(await submitAction({action:"register_product",productKey,externalTenantRef:tenantRef,externalWorkspaceRef:workspaceRef})){setTenantRef("");setWorkspaceRef("");}}} style={actionButton}>Register pending connection</button>
      </article>
    </div>
  </section>;
}

const fieldLabel: CSSProperties = {display:"block",fontSize:12,color:"#8da4bb",marginTop:10,marginBottom:5};
const fieldInput: CSSProperties = {width:"100%",padding:"10px 12px",borderRadius:8,border:"1px solid #365168",background:"#0c1b2a",color:"#f5f8fb"};
const actionButton: CSSProperties = {border:0,borderRadius:8,padding:"9px 12px",background:"#43d6c5",color:"#071b27",fontWeight:700,cursor:"pointer"};
