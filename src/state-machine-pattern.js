/**
 * Architectural Pattern: Deterministic State Interceptor & Human-Takeover Lock
 * Note: Proprietary business rules, regex routing tables, and VIP logic redacted.
 */
const staticData = $getWorkflowStaticData('global');
staticData.menuSessions = staticData.menuSessions || {};

const session = staticData.menuSessions[senderId] || {
  step: 'IDLE',
  selectedPackage: null,
  timestamp: 0
};

// 1. Bidirectional Human-Takeover Collision Lock (20-min auto-expiry)
if (isFromMe && !isBotGeneratedMessage) {
  staticData.menuSessions[senderId] = { step: 'ESCALATED', timestamp: Date.now() };
}

if (session.step === 'ESCALATED') {
  const isExpired = (Date.now() - session.timestamp) > 1200000;
  if (isUserResetCommand || isExpired) {
    session.step = 'IDLE';
  }
}

// 2. Deterministic State Transitions (Bypassing LLM for Structured Flows)
let effectiveCommand = normalizedInput;
if (session.step === 'HUB_OPEN') {
  const commandMap = { '1': 'TIERS', '2': 'TECH_INQUIRY', '3': 'OPEN_TICKET', '4': 'LIVE_AGENT' };
  effectiveCommand = commandMap[normalizedInput] || normalizedInput;
  if (!commandMap[normalizedInput]) session.step = 'IDLE';
}

// 3. Silent Drop Guardrail (Self-Echo, Empty Media, or Active Human Session)
const isSilentDrop = isFromMe || isEmptyPayload || (session.step === 'ESCALATED' && !isEscalationTrigger);

return {
  json: {
    ...input,
    _menu_meta: { isSilentDrop, senderId, cleanText: effectiveCommand, currentStep: session.step }
  }
};
