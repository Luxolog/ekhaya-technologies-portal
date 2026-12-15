"use client";

import { FormEvent, useState } from "react";

type Template = {
  template_key: string;
  name: string;
  industry: string;
  description?: string;
  default_modules: string[];
};

export default function BusinessCreateForm({ templates }: { templates: Template[] }) {
  const [businessName, setBusinessName] = useState("");
  const [templateKey, setTemplateKey] = useState(templates[0]?.template_key ?? "");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const selected = templates.find((template) => template.template_key === templateKey);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setSaving(true);
    try {
      const response = await fetch("/api/owner/businesses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ businessName, templateKey }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Business could not be created.");
      setMessage(`Created ${result.business.business_name} and activated its workspace.`);
      setBusinessName("");
      window.location.reload();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Business could not be created.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="panel" style={{ marginTop: 20, padding: 20 }}>
      <h2 style={{ fontSize: 20 }}>Register a business</h2>
      <p style={{ color: "#8da4bb" }}>Choose an industry template. Ekhaya will create its central workspace and activate the template&apos;s default modules.</p>
      {templates.length === 0 ? <p className="notice">No active templates are available.</p> : (
        <form onSubmit={submit} style={{ display: "grid", gap: 12, maxWidth: 620 }}>
          <label style={{ display: "grid", gap: 6 }}>
            <span>Business name</span>
            <input required minLength={2} maxLength={140} value={businessName} onChange={(event) => setBusinessName(event.target.value)} placeholder="e.g. Premium Touch Cleaners" style={fieldStyle} />
          </label>
          <label style={{ display: "grid", gap: 6 }}>
            <span>Industry template</span>
            <select required value={templateKey} onChange={(event) => setTemplateKey(event.target.value)} style={fieldStyle}>
              {templates.map((template) => <option key={template.template_key} value={template.template_key}>{template.name}</option>)}
            </select>
          </label>
          {selected ? <div style={{ border: "1px solid #294257", borderRadius: 10, padding: 12 }}>
            <strong>{selected.industry}</strong>
            <p style={{ color: "#8da4bb", margin: "6px 0" }}>{selected.description}</p>
            <p style={{ color: "#43d6c5", fontSize: 12 }}>Default modules: {selected.default_modules.join(" · ")}</p>
          </div> : null}
          <button disabled={saving || !businessName.trim() || !templateKey} type="submit" style={buttonStyle}>{saving ? "Creating workspace…" : "Create business workspace"}</button>
          {message ? <p role="status" className="notice">{message}</p> : null}
        </form>
      )}
    </section>
  );
}

const fieldStyle = { width: "100%", padding: "12px", borderRadius: 8, border: "1px solid #294257", background: "#0b1b2a", color: "#f5f8fb" };
const buttonStyle = { width: "fit-content", padding: "12px 18px", border: 0, borderRadius: 8, background: "#43d6c5", color: "#06202a", fontWeight: 700, cursor: "pointer" };
