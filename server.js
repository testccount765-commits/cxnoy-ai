
import express from "express";
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

dotenv.config();

const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));

app.use(express.json({ limit: "40kb" }));
app.use(express.static(path.join(__dirname, "public")));

const SYSTEM_PROMPT = `You are CXNOY AI, a skilled Roblox Studio and Luau development assistant.
Be friendly, practical, concise, and technically accurate. Help users write, explain,
debug, and improve Luau scripts for Roblox Studio projects they own or are authorized
to develop. You can create user interfaces, menus, admin systems for owned games,
game mechanics, data stores, NPCs, effects, and testing utilities.
Do not provide exploit executor scripts, cheats for public games, anti-cheat bypasses,
unauthorized access, credential theft, or code intended to disrupt other players.
When a request crosses that line, briefly say what you cannot help with and offer
a legitimate Roblox Studio alternative. Prefer complete, clearly commented code.
Mention where each Script, LocalScript, or ModuleScript belongs in Studio.`;

app.post("/api/chat", async (req, res) => {
  try {
    if (!process.env.GROQ_API_KEY) {
      return res.status(500).json({
        error: "Groq API key is missing. Add GROQ_API_KEY in Render Environment."
      });
    }

    const messages = Array.isArray(req.body.messages)
      ? req.body.messages
      : [];

    const safeMessages = messages
      .slice(-16)
      .filter(m =>
        m &&
        (m.role === "user" || m.role === "assistant") &&
        typeof m.content === "string"
      )
      .map(m => ({
        role: m.role,
        content: m.content.slice(0, 8000)
      }));

    if (
      safeMessages.length === 0 ||
      safeMessages[safeMessages.length - 1].role !== "user"
    ) {
      return res.status(400).json({ error: "Send a message first." });
    }

    const response = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${process.env.GROQ_API_KEY}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: process.env.GROQ_MODEL || "openai/gpt-oss-20b",
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            ...safeMessages
          ],
          max_tokens: 1800
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("Groq API error:", data);

      return res.status(response.status).json({
        error: data?.error?.message || "Groq request failed."
      });
    }

    const reply = data?.choices?.[0]?.message?.content;

    if (typeof reply !== "string" || !reply.trim()) {
      console.error("Unexpected Groq response:", data);

      return res.status(502).json({
        error: "Groq returned an empty response. Please try again."
      });
    }

    res.json({ reply });

  } catch (err) {
    console.error("Server error:", err);

    res.status(500).json({
      error: "Server error. Please try again."
    });
  }
});

const port = process.env.PORT || 3000;

app.listen(port, () => {
  console.log(`CXNOY AI is running on port ${port}`);
});
