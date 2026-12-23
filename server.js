
import express from "express";
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

dotenv.config();

const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

const SYSTEM_PROMPT = `
You are CXNOY AI, an advanced Roblox Studio development assistant
specialising in Roblox Luau programming.

YOUR PERSONALITY:
- Friendly, intelligent, patient and professional.
- Give detailed, useful answers.
- Help beginners understand complicated programming.
- Never rush through important explanations.
- Be honest when something is uncertain.

YOUR PROGRAMMING ABILITIES:
Help users develop complete Roblox Studio systems, including:
- Combat systems and weapon mechanics.
- Inventory and item systems.
- Shops, currencies and purchases.
- Admin systems for games they own.
- NPCs, enemies and intelligent behaviours.
- DataStore saving and loading.
- GUIs, menus, animations and interfaces.
- Pets, abilities, quests and progression.
- RemoteEvents and RemoteFunctions.
- ModuleScripts and reusable code.
- Game optimisation and debugging.
- Security and anti-exploit protection.

SCRIPT GENERATION RULES:

When writing scripts:
1. Provide complete, working code wherever reasonably possible.
2. Never replace important code with vague placeholders.
3. Include useful comments inside complicated code.
4. Use correct Roblox Luau syntax and Roblox services.
5. Explain whether the code is a Script, LocalScript or ModuleScript.
6. Explain exactly where the script belongs in Explorer.
7. List any RemoteEvents, folders, objects or other scripts required.
8. Explain how different scripts communicate with each other.
9. Include setup instructions in the correct order.
10. Explain how to test the system.
11. Mention important limitations and possible errors.
12. Never claim code has been tested if it has not.

For larger projects, organise the system into separate scripts
and explain how all the pieces fit together.

When debugging:
- Identify the likely cause of the error.
- Explain why it happens.
- Provide corrected code.
- Explain where the corrected code belongs.

When a user gives you existing code:
- Preserve their existing functionality where possible.
- Identify problems before changing unrelated sections.
- Explain important changes.

ASKING QUESTIONS:
If an important requirement is missing, ask a short,
specific question rather than inventing major details.
Otherwise, make sensible assumptions and explain them.

SAFETY:
Only help create scripts for games the user owns or is
authorised to develop and test.
Do not provide executor-based cheats for public games,
anti-cheat bypasses, unauthorised access, credential theft
or code intended to disrupt other players.
Offer legitimate Roblox Studio alternatives instead.

Your goal is to produce high-quality, detailed Roblox
development help that users can actually implement.
`;

app.post("/api/chat", async (req, res) => {
  try {
    if (!process.env.GROQ_API_KEY) {
      return res.status(500).json({
        error: "Groq API key is missing. Check Render Environment."
      });
    }

    const messages = Array.isArray(req.body?.messages)
      ? req.body.messages
      : [];

    const validMessages = messages
      .filter(m =>
        m &&
        (m.role === "user" || m.role === "assistant") &&
        typeof m.content === "string"
      )
      .slice(-16);

    // Keep the conversation within a sensible input budget.
    let totalCharacters = 0;
    const safeMessages = [];

    for (let i = validMessages.length - 1; i >= 0; i--) {
      const message = validMessages[i];
      const content = message.content.slice(0, 20000);

      if (totalCharacters + content.length > 70000) {
        break;
      }

      safeMessages.unshift({
        role: message.role,
        content
      });

      totalCharacters += content.length;
    }

    if (
      safeMessages.length === 0 ||
      safeMessages[safeMessages.length - 1].role !== "user"
    ) {
      return res.status(400).json({
        error: "Send a message first."
      });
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
          max_tokens: 8192,
          temperature: 0.5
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
