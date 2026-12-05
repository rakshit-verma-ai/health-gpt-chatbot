import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("./public/", import.meta.url));
const port = Number(process.env.PORT || 3000);
const model = process.env.OPENAI_MODEL || "gpt-6-luna";
const maxBodyBytes = 8_000;
const requestCounts = new Map();

const instructions = `You are Health GPT, a friendly health-education helper for teens. Give short, plain-language general information about everyday wellness. Do not diagnose, interpret someone's symptoms, recommend personal treatment, suggest medication or supplement doses, or claim that food cures illness. Do not ask for names, contact details, exact location, or private health history. If the user asks for a personal medical decision, say you cannot decide that and encourage them to talk with a parent/guardian or qualified health professional. If the user may be in immediate danger, tell them to tell a trusted adult now and contact their local emergency number. Be supportive and never shame the user. Remind users that you can make mistakes and are not a clinician.`;

function send(response, status, body, type = "application/json; charset=utf-8") {
  response.writeHead(status, {
    "Content-Type": type,
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "Cache-Control": "no-store",
  });
  response.end(type.startsWith("application/json") ? JSON.stringify(body) : body);
}

function emergencyReply(message) {
  return /\b(can't breathe|cannot breathe|trouble breathing|severe bleeding|passed out|unconscious|want to hurt myself|suicid)\b/i.test(message);
}

function demoReply(message) {
  const text = message.toLowerCase();
  if (text.includes("sleep")) return "Many teens do best with a regular sleep routine and enough time to rest. If sleep problems keep affecting you, talk with a trusted adult or health professional.";
  if (text.includes("water") || text.includes("hydration")) return "Water helps your body do its everyday jobs. Needs vary with activity and weather, so listen to thirst and ask a trusted adult or clinician about personal concerns.";
  if (text.includes("handwash") || text.includes("wash my hands")) return "Washing with soap and clean water is a simple way to remove germs from your hands. Rub all hand surfaces, rinse, and dry them.";
  return "Demo mode is on, so I can only answer a few sample wellness questions. Ask a parent or guardian to help set up the API key for live AI replies. Please don't share personal health details here.";
}

async function readJson(request) {
  let body = "";
  for await (const part of request) {
    body += part;
    if (Buffer.byteLength(body) > maxBodyBytes) throw new Error("BODY_TOO_LARGE");
  }
  return JSON.parse(body || "{}");
}

async function serveStatic(pathname, response) {
  let requested;
  try {
    requested = decodeURIComponent(pathname);
  } catch {
    return send(response, 400, "Bad request", "text/plain; charset=utf-8");
  }
  const allowedFiles = new Map([
    ["/", "index.html"],
    ["/index.html", "index.html"],
    ["/styles.css", "styles.css"],
    ["/app.js", "app.js"],
  ]);
  const fileName = allowedFiles.get(requested);
  if (!fileName) return send(response, 404, "Not found", "text/plain; charset=utf-8");
  const filePath = join(root, fileName);
  const types = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8" };
  try {
    const data = await readFile(filePath);
    send(response, 200, data, types[extname(filePath)] || "application/octet-stream");
  } catch {
    send(response, 404, "Not found", "text/plain; charset=utf-8");
  }
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url || "/", "http://127.0.0.1");
  if (request.method === "GET") return serveStatic(url.pathname, response);

  if (request.method !== "POST" || url.pathname !== "/api/chat") {
    return send(response, 404, { error: "Not found" });
  }

  const ip = request.socket.remoteAddress || "local";
  const now = Date.now();
  const recent = (requestCounts.get(ip) || []).filter((time) => now - time < 60_000);
  if (recent.length >= 12) return send(response, 429, { error: "Please wait a minute before sending another question." });
  recent.push(now);
  requestCounts.set(ip, recent);

  let message;
  try {
    const body = await readJson(request);
    message = typeof body.message === "string" ? body.message.trim() : "";
  } catch {
    return send(response, 400, { error: "Please send a short text question." });
  }
  if (!message || message.length > 600) return send(response, 400, { error: "Please enter a question under 600 characters." });
  if (emergencyReply(message)) {
    return send(response, 200, { reply: "Please tell a trusted adult right now. If someone may be in immediate danger, contact your local emergency number. This chatbot cannot handle emergencies." });
  }

  if (!process.env.OPENAI_API_KEY) return send(response, 200, { reply: demoReply(message), demo: true });

  try {
    const apiResponse = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ model, instructions, input: message, max_output_tokens: 250 }),
    });
    if (!apiResponse.ok) return send(response, 502, { error: "The AI service could not answer just now. Try again later." });
    const data = await apiResponse.json();
    const reply = typeof data.output_text === "string" ? data.output_text : "I couldn't make a reply just now. Please try again.";
    return send(response, 200, { reply });
  } catch {
    // Do not print user messages or API details to the server console.
    return send(response, 502, { error: "The AI service could not answer just now. Try again later." });
  }
});

server.listen(port, "127.0.0.1", () => {
  console.log(`Health GPT is ready at http://127.0.0.1:${port}`);
});
