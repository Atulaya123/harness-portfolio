import cv from '../data/claims.json' with { type: 'json' };

const topics = {
  kafka: ['kafka', 'apache kafka', 'transactional outbox'],
  java: ['java', 'spring boot'],
  identity: ['identity', 'oauth', 'oidc', 'saml', 'rbac'],
  delivery: ['github actions', 'ansible', 'release engineering'],
  operations: ['on-call', 'incident response'],
  llm: ['langgraph', 'rag', 'mcp'],
  evaluation: ['evals', 'evaluations', 'model evaluation'],
};

const normalize = (/** @type {string} */ value) =>
  value.trim().toLowerCase().replace(/[?!.]+$/, '').replace(/\s+/g, ' ');

/** @param {string} question */
export function answer(question) {
  const text = normalize(question);
  const topic = text.replace(/^(?:has he used|does he know|what about|tell me about|show me)\s+/, '');
  for (const [id, names] of Object.entries(topics)) {
    if (names.includes(topic)) {
      const quote = cv.claims[/** @type {keyof typeof cv.claims} */ (id)];
      if (verifies(id, quote)) return { verdict: 'verified', id, quote };
    }
  }
  return { verdict: 'refused', id: null, quote: null };
}

/** @param {string} id @param {string} quote */
export function verifies(id, quote) {
  return Object.hasOwn(cv.claims, id) &&
    cv.claims[/** @type {keyof typeof cv.claims} */ (id)] === quote;
}

/** @param {string} text */
export function enclose(text) {
  return { trust: 'untrusted', channel: 'visitor input', content: text, executed: false };
}
