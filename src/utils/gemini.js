import { FALLBACK_NOTES } from '../data/defaultConfig';

function pickFallback(moodId, tracks) {
  const pool = FALLBACK_NOTES[moodId] || FALLBACK_NOTES.miss;
  const note = pool[Math.floor(Math.random() * pool.length)];
  const matchedIndex = tracks.findIndex((t) => t.mood === moodId);
  const trackIndex = matchedIndex >= 0 ? matchedIndex : Math.floor(Math.random() * tracks.length);
  return {
    note,
    trackIndex,
    source: 'handcrafted'
  };
}

export async function generateMoodNote({
  apiKey,
  moodCard,
  customThought,
  partnerNickname,
  timeLabel,
  currentTrackTitle,
  tracks
}) {
  const cleanKey = (apiKey || '').trim();
  const moodId = moodCard?.id || 'miss';

  if (!cleanKey) {
    return pickFallback(moodId, tracks);
  }

  const trackList = tracks
    .slice(0, 20)
    .map((t, i) => `${i}: "${t.title}" — ${t.artist}`)
    .join('\n');

  const prompt = [
    `You are writing a short, private romantic note inside a music keepsake app called "heyme" for ${partnerNickname || 'someone special'}.`,
    `Time of day: ${timeLabel}.`,
    `Currently playing track: "${currentTrackTitle || 'None yet'}".`,
    customThought
      ? `What she typed on her mind: "${customThought}".`
      : `Selected mood card: "${moodCard?.label}" (tone hint: ${moodCard?.promptHint || 'warm and genuine'}).`,
    `Available playlist tracks:\n${trackList}`,
    `Respond ONLY in valid JSON with keys:`,
    `- "note": 2 to 3 warm, natural, un-clichéd sentences (max 55 words). No hashtags, no emojis.`,
    `- "trackIndex": integer index of the single best matching track from the list above.`
  ].join('\n\n');

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(cleanKey)}`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': cleanKey
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.85,
          responseMimeType: 'application/json'
        }
      })
    });

    if (!res.ok) {
      throw new Error(`Gemini HTTP ${res.status}`);
    }

    const data = await res.json();
    const rawText = (data?.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
    const cleanedText = rawText.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();

    let note = null;
    let trackIndex = 0;

    try {
      const parsed = JSON.parse(cleanedText);
      note = typeof parsed.note === 'string' && parsed.note.trim() ? parsed.note.trim() : null;
      const rawIndex = Number(parsed.trackIndex);
      if (Number.isInteger(rawIndex) && rawIndex >= 0 && rawIndex < tracks.length) {
        trackIndex = rawIndex;
      }
    } catch {
      if (cleanedText) {
        note = cleanedText;
        const matched = tracks.findIndex((t) => t.mood === moodId);
        trackIndex = matched >= 0 ? matched : 0;
      }
    }

    if (!note) throw new Error('Empty note');

    return {
      note,
      trackIndex,
      source: 'gemini'
    };
  } catch {
    return {
      ...pickFallback(moodId, tracks),
      fallbackReason: true
    };
  }
}
