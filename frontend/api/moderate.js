const URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();
  const { imageBase64 } = req.body || {};
  if (!imageBase64) return res.status(400).json({ approved: false, reason: "No image." });

  try {
    const r = await fetch(URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: "You moderate photos for a college marketplace." }] },
        contents: [{
          parts: [
            { inline_data: { mime_type: "image/jpeg", data: imageBase64 } },
            { text: 'Return JSON: {"adult":bool,"violent":bool,"weapons_or_drugs":bool,"reason":"short reason"}. adult = nudity or sexual content.' }
          ]
        }],
        generationConfig: { responseMimeType: "application/json" }
      })
    });
    const data = await r.json();

    if (data.error) {
      console.error("Gemini error:", data.error);
      return res.status(500).json({ approved: false, reason: "Photo check unavailable: " + data.error.message });
    }

    if (data.promptFeedback?.blockReason || !data.candidates?.length) {
      return res.json({ approved: false, reason: "This photo isn't allowed on Pass the Parcel." });
    }

    const out = JSON.parse(data.candidates[0].content.parts[0].text);
    const approved = !out.adult && !out.violent && !out.weapons_or_drugs;
    res.json({ approved, reason: approved ? "" : `This photo isn't allowed on Pass the Parcel (${out.reason}).` });
  } catch (e) {
    console.error(e);
    res.status(500).json({ approved: false, reason: "Check failed." });
  }
}