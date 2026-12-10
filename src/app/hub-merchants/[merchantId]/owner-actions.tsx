"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type StoreItem = { id: string; name: string; status: string; canRestore: boolean };

export default function HubOwnerActions({
  merchantId,
  accountStatus,
  stores,
}: {
  merchantId: string;
  accountStatus: string;
  stores: StoreItem[];
}) {
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function execute(action: string, storeId?: string) {
    if (reason.trim().length < 10) {
      setError("Enter a reason of at least 10 characters before continuing.");
      return;
    }
    const target = storeId ? stores.find(store => store.id === storeId)?.name ?? "this store" : "this merchant";
    const verb = action.split(".").at(-1)?.replaceAll("_", " ") ?? "apply this action";
    if (!window.confirm(`Confirm ${verb} for ${target}? This action will be recorded in the audit log.`)) return;

    setBusy(storeId ?? "merchant");
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/owner/hub-actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, merchantId, ...(storeId ? { storeId } : {}), reason: reason.trim() }),
      });
      const result = await response.json() as { success?: boolean; error?: string; auditWarning?: string | null };
      if (!response.ok || !result.success) throw new Error(result.error ?? "The action could not be completed.");
      setMessage(result.auditWarning ?? "Action completed and recorded.");
      setReason("");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The action could not be completed.");
    } finally {
      setBusy("");
    }
  }

  return (
    <section className="panel" style={{marginTop:24}}>
      <h2 style={{marginTop:0}}>Owner controls</h2>
      <p style={{color:"#8da4bb",fontSize:13}}>These actions preserve merchant data. Each action requires confirmation and a recorded reason.</p>
      <label style={{display:"grid",gap:8,color:"#8da4bb",fontSize:13}}>
        Reason for administrative action
        <textarea
          value={reason}
          onChange={event => setReason(event.target.value)}
          minLength={10}
          maxLength={1000}
          rows={3}
          placeholder="Enter the reason (minimum 10 characters)"
          style={{width:"100%",boxSizing:"border-box",padding:12,border:"1px solid #294257",borderRadius:9,background:"#0b1b2a",color:"#f5f8fb",resize:"vertical"}}
        />
      </label>
      <div style={{display:"flex",gap:10,flexWrap:"wrap",marginTop:12}}>
        {accountStatus === "suspended"
          ? <button type="button" disabled={Boolean(busy) || reason.trim().length<10} onClick={() => execute("merchant.reactivate")} style={buttonStyle}>Reactivate merchant</button>
          : <button type="button" disabled={Boolean(busy) || reason.trim().length<10} onClick={() => execute("merchant.suspend")} style={buttonStyle}>Suspend merchant</button>}
      </div>
      <div style={{display:"grid",gap:10,marginTop:20}}>
        <strong>Store controls</strong>
        {stores.map(store => {
          const action = store.status === "published" ? "store.unpublish" : store.canRestore ? "store.restore" : null;
          const label = store.status === "published" ? "Unpublish store" : store.canRestore ? "Restore store" : "No owner restore pending";
          return <div key={store.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,flexWrap:"wrap",borderTop:"1px solid #294257",paddingTop:10}}>
            <span>{store.name} <span style={{color:"#8da4bb",fontSize:12}}>· {store.status}</span></span>
            {action
              ? <button type="button" disabled={Boolean(busy) || reason.trim().length<10} onClick={() => execute(action,store.id)} style={buttonStyle}>{busy === store.id ? "Working…" : label}</button>
              : <span style={{color:"#8da4bb",fontSize:12}}>{label}</span>}
          </div>;
        })}
        {stores.length===0?<p style={{color:"#8da4bb",fontSize:13}}>No stores to manage.</p>:null}
      </div>
      {error?<p role="alert" style={{color:"#f08b8b",marginBottom:0}}>{error}</p>:null}
      {message?<p role="status" style={{color:"#43d6c5",marginBottom:0}}>{message}</p>:null}
    </section>
  );
}

const buttonStyle = {
  padding:"10px 13px",
  border:"1px solid #36536a",
  borderRadius:8,
  background:"#10283a",
  color:"#f5f8fb",
  fontWeight:650,
  cursor:"pointer",
} as const;
