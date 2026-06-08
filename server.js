if (process.env.NODE_ENV !== 'production') {
  require('dotenv').config();
}

const express = require('express');
const Anthropic = require('@anthropic-ai/sdk');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3002;

app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

// ---------------------------------------------------------------------------
// POST /api/generate — generate AHTR draft from consult notes (free, no auth)
// ---------------------------------------------------------------------------
app.post('/api/generate', async (req, res) => {
  const { notes } = req.body;
  if (!notes?.trim()) {
    return res.status(400).json({ error: 'No notes provided.' });
  }
  if (notes.length > 8000) {
    return res.status(400).json({ error: 'Notes too long — please keep under 8000 characters.' });
  }

  const prompt = `You are helping an NSW Accredited Exercise Physiologist (AEP) draft a SIRA Allied Health Treatment Request (AHTR, form SIRA09191).

From the clinical notes below, produce a structured AHTR draft. Format your output as PLAIN TEXT with each section as a heading in ALL CAPS followed by a colon and the content beneath it. Do not use markdown, JSON, or bullet points — write as flowing clinical prose under each heading.

SECTION HEADINGS (use exactly these, in this order):
PATIENT DETAILS
CLAIM DETAILS
INJURY AND SYMPTOMS
FUNCTIONAL STATUS — WORK
FUNCTIONAL STATUS — ACTIVITIES
STANDARDISED OUTCOME MEASURES
BARRIERS AND STRATEGIES
TREATMENT GOALS
PROPOSED INTERVENTION
SERVICES REQUESTED
CLINICIAN FLAGS

RULES:
- Use ONLY information explicitly present in the notes. Never invent clinical facts, names, dates, scores, or costs.
- If a section cannot be populated from the notes, write "Insufficient information in notes — clinician to complete."
- Write in third person (e.g. "The client reports…", "The clinician notes…").
- Keep each section concise and clinically appropriate for insurer review.
- In CLINICIAN FLAGS, list any fields you could not complete and any assumptions made — so the clinician knows exactly what to review before signing.

CLINICAL NOTES:
"""
${notes.trim()}
"""`;

  try {
    const message = await anthropic.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 2048,
      messages: [{ role: 'user', content: prompt }],
    });

    const text = message.content
      .filter(b => b.type === 'text')
      .map(b => b.text)
      .join('')
      .trim();

    res.json({ draft: text });
  } catch (e) {
    console.error('Generation error:', e.message);
    res.status(500).json({ error: 'Generation failed. Please try again.' });
  }
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`AlliedScribe running at http://localhost:${PORT}`);
});
