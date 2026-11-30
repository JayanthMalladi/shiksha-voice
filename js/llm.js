/**
 * js/llm.js - Optional LLM upgrade (P3, off by default)
 * Only used when matcher returns "none" and user has configured an API key.
 */

const LLM_ENABLED = false; // off by default per spec

export async function askLLM(doubtText, classLevel) {
  if (!LLM_ENABLED) return null;
  const apiKey = localStorage.getItem('sv_api_key');
  if (!apiKey) return null;

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerously-allow-browser': 'true',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-5-5',
        max_tokens: 1024,
        system: 'explain like a kind Hindi-medium teacher for Class ' + classLevel + ', 5-7 short Devanagari sentences, simple words, one desi analogy, NCERT-correct, no markdown',
        messages: [{ role: 'user', content: doubtText }],
      }),
    });

    if (!response.ok) return null;
    const data = await response.json();
    if (data.stop_reason !== 'end_turn') return null;
    const text = data.content[0]?.text;
    if (!text) return null;
    return text.split(/[।
]/).filter(s => s.trim());
  } catch {
    return null; // silent fallback per spec
  }
}

export default { askLLM };
