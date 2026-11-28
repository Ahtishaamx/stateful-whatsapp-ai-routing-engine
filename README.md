# Stateful WhatsApp AI Routing & CRM Engine

A production-grade, self-hosted automation engine built with **n8n**, **Evolution API v2**, **Docker**, and **Google Gemini** that eliminates LLM hallucinations, race conditions, and unverified CRM entries in high-volume customer messaging.

---

## The Engineering Problems Solved

Standard "no-code AI chatbots" break in real-world operations. This architecture was engineered to solve four specific production failure points:

1. **Eliminating LLM Pricing & Menu Hallucinations (Deterministic State Interception):**
   Instead of letting an LLM guess package prices or menu options, a custom JavaScript state machine (`Menu_State_Parser`) tracks per-user session states (`IDLE`, `HUB_OPEN`, `AWAITING_PACKAGE`, `AWAITING_ADDON`, `ESCALATED`) and intercepts structured commands in `<100ms` with zero token burn.
2. **Bidirectional Human-Takeover Race-Condition Locks:**
   When a live human agent steps into a WhatsApp chat (`fromMe: true` webhook event) or a lead triggers escalation, the state machine immediately locks the thread into `ESCALATED` mode for 20 minutes—preventing the AI from talking over the human agent, with instant `/RESUME` or `MENU` recovery.
3. **Live WhatsApp Number Verification Prior to CRM Insertion:**
   Before writing captured leads to the master ledger, the pipeline normalizes local/international phone formats (`03XX...` -> `923XX...`) and queries Evolution API's `/chat/whatsappNumbers` endpoint in real time. Unregistered or fake numbers are rejected in-thread while preserving the user's 20-turn memory context.
4. **Sequential One-Question Lead Scoping & VIP Priority Routing:**
   Enforces a strict single-question capture sequence (`Full Name` -> `Business Domain` -> `WhatsApp Number`) alongside phonetic founder-name recognition and multi-step VIP caller verification.

---

## System Architecture
![Workflow Canvas](assets/workflow-canvas.png)

```text
[Evolution API v2 Webhook (messages.upsert)]
        │
        ▼
[Menu_State_Parser (JS State Machine)] ──► Silent Drop (Self-Echo / Empty Media / Active Human Lock)
        │
        ▼
[Menu_State_Interceptor (Regex & State Switch)]
   ├──► Deterministic Paths (<100ms): 4-Option Directory | Visual Pricing Menu | Dynamic Quote Engine | VIP & Live Escalation
   └──► Fallback Path: [Synapse Architecture Agent (Gemini + 20-Turn Session Memory)]
                              │
                              ▼
               [Data Router & Intercept Firewall]
                  ├──► [LEAD_CAPTURED] ──► Payload Sanitizer ──► Live WhatsApp Number Check ──► Master Ledger (Google Sheets)
                  ├──► [AGENT_PING]    ──► Instant Admin Alert + Bot Auto-Mute
                  └──► Conversational Reply ──► Tag Sanitizer ──► Outbound WhatsApp Dispatch
```

---

## Tech Stack

- **Orchestration & State Engine:** n8n (Self-Hosted v2.36+) + Custom JavaScript (`$getWorkflowStaticData`)
- **WhatsApp Gateway:** Evolution API v2 (Dockerized)
- **LLM & Memory:** Google Gemini + Session-Keyed Sliding Context Window (`20` turns)
- **Data Ledger & Validation:** Google Sheets API + RESTful Number Verification

---

## Repository Structure

- `src/state-machine-pattern.js` — Sanitized state-machine & payload normalization logic
- `assets/workflow-canvas.png` — Full n8n production node topology
