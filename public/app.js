const FREE_USE_KEY = 'alliedscribe_free_used';

function hasUsedFree() {
  return localStorage.getItem(FREE_USE_KEY) === '1';
}
function markFreeUsed() {
  localStorage.setItem(FREE_USE_KEY, '1');
}

async function handleGenerate() {
  const notes = document.getElementById('notes-input').value.trim();
  if (!notes) {
    showError('Please paste your consult notes before generating.');
    return;
  }

  if (hasUsedFree()) {
    showSoftGateBlocking();
    return;
  }

  setLoading(true);
  hideError();
  hideResult();

  try {
    const res = await fetch('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ notes }),
    });

    const data = await res.json();

    if (!res.ok) {
      showError(data.error || 'Something went wrong. Please try again.');
      return;
    }

    markFreeUsed();
    showResult(data.draft);
  } catch (e) {
    showError('Network error — please check your connection and try again.');
  } finally {
    setLoading(false);
  }
}

function showResult(draft) {
  document.getElementById('draft-output').textContent = draft;
  const resultArea = document.getElementById('result-area');
  resultArea.hidden = false;
  resultArea.scrollIntoView({ behavior: 'smooth', block: 'start' });

  // Show soft gate after a short delay so they read the draft first
  setTimeout(() => {
    document.getElementById('soft-gate').hidden = false;
  }, 2000);
}

function hideResult() {
  document.getElementById('result-area').hidden = true;
  document.getElementById('soft-gate').hidden = true;
}

function showSoftGateBlocking() {
  // If they've already used their free go, scroll to result area and show gate
  const resultArea = document.getElementById('result-area');
  const draftOutput = document.getElementById('draft-output');

  if (!draftOutput.textContent) {
    // No previous draft shown — show a message in the result area
    draftOutput.textContent = 'You have used your free generation. Create a free account to continue.';
  }

  resultArea.hidden = false;
  document.getElementById('soft-gate').hidden = false;
  resultArea.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function setLoading(loading) {
  const btn = document.getElementById('generate-btn');
  const text = btn.querySelector('.btn-text');
  const spinner = btn.querySelector('.btn-spinner');
  btn.disabled = loading;
  text.hidden = loading;
  spinner.hidden = !loading;
}

function showError(message) {
  const area = document.getElementById('error-area');
  document.getElementById('error-message').textContent = message;
  area.hidden = false;
}

function hideError() {
  document.getElementById('error-area').hidden = true;
}

function copyDraft() {
  const text = document.getElementById('draft-output').textContent;
  navigator.clipboard.writeText(text).then(() => {
    const btn = document.querySelector('.result-title-row .btn-ghost');
    const original = btn.textContent;
    btn.textContent = 'Copied!';
    setTimeout(() => { btn.textContent = original; }, 1500);
  });
}

function handleSignup(event) {
  event.preventDefault();
  const email = document.getElementById('gate-email').value;
  // Placeholder — wire to your signup flow
  alert(`Thanks! We'll set up your free account for ${email}. (Signup flow to be connected.)`);
}
