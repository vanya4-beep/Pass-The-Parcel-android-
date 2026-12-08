const URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();
  const contents = (req.body?.messages || []).slice(-10).map(m => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: String(m.content).slice(0, 1000) }]
  }));

  try {
    const r = await fetch(URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: "You are Parcel Assistant, the help bot inside Pass the Parcel, a campus marketplace where college students buy, sell and reuse items. How the app works: to list an item, open List an Item, add a photo and details, then publish; tap the heart on a listing to save it (see the Saved tab); open an item and tap Message seller to chat; place an order from the item details and find orders under Profile > My Orders; sign up with your college email, which must match your college's supported domain; use Forgot password on the login screen. Photos are checked automatically and inappropriate ones are rejected. Only help with the app and safe campus buying, selling and meetups. Keep answers short and friendly." }] },
        contents
      })
    });
    const data = await r.json();
    if (data.error) {
      console.error("Gemini error:", data.error);
      return res.json({ reply: "Sorry, I couldn't answer that. (Debug: " + data.error.message + ")" });
    }
    const reply = data.candidates?.[0]?.content?.parts?.[0]?.text || "Sorry, I couldn't answer that. (Debug: empty reply)";
    res.json({ reply });
  } catch (e) {
    console.error(e);
    res.status(500).json({ reply: "Sorry, something went wrong." });
  }
}