// Load this directory as an unpacked extension and open its popup.
// Keep the popup open until the result appears. No network or host access.
const result = document.getElementById('result');
const url = chrome.runtime.getURL('offscreen.html');

async function readId() {
  const contexts = await chrome.runtime.getContexts({
    contextTypes: ['OFFSCREEN_DOCUMENT'],
    documentUrls: [url],
  });
  if (contexts.length !== 1 || contexts[0].documentUrl !== url) {
    throw new Error('Expected one matching offscreen context');
  }
  const { documentId } = contexts[0];
  if (typeof documentId !== 'string' || !documentId) {
    throw new Error('Missing offscreen documentId');
  }
  return documentId;
}

async function check() {
  // Recover if the popup was closed during a previous run.
  const existing = await chrome.runtime.getContexts({ contextTypes: ['OFFSCREEN_DOCUMENT'] });
  if (existing.length) {
    await chrome.offscreen.closeDocument();
  }
  let previous;
  for (let i = 0; i < 2; i++) {
    await chrome.offscreen.createDocument({
      url,
      reasons: ['DOM_PARSER'],
      justification: 'Check document identity across two offscreen lifetimes',
    });
    try {
      const id = await readId();
      if (id !== await readId()) throw new Error('ID changed within a document');
      if (id === previous) throw new Error('ID reused after recreation');
      previous = id;
    } finally {
      await chrome.offscreen.closeDocument();
    }
  }
}

check().then(
  () => { result.textContent = 'PASS: stable per document, distinct after recreation'; },
  error => { result.textContent = 'FAIL: ' + error.message; },
);
