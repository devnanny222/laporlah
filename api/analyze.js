export const config = { maxDuration: 60 };

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  try {
    const { prompt, imageDataUrl } = req.body || {};
    if (!prompt || !imageDataUrl) {
      return res.status(400).json({ error: "Missing prompt or image" });
    }
    const r = await fetch("https://router.huggingface.co/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.HF_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.HF_MODEL,
        max_tokens: 2000,
        temperature: 0.2,
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: prompt },
              { type: "image_url", image_url: { url: imageDataUrl } },
            ],
          },
        ],
      }),
    });
    const data = await r.json();
    if (!r.ok) return res.status(r.status).json({ error: data });
    res.status(200).json({ text: data.choices?.[0]?.message?.content || "" });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: String(e) });
  }
}
