const form = document.querySelector("#chat-form");
const input = document.querySelector("#message-input");
const messages = document.querySelector("#messages");
const sendButton = document.querySelector("#send-button");
const clearButton = document.querySelector("#clear-button");
const statusLine = document.querySelector("#status");

function addMessage(text, role) {
  const article = document.createElement("article");
  article.className = `message ${role}`;
  if (role === "assistant") {
    const avatar = document.createElement("span");
    avatar.className = "avatar";
    avatar.setAttribute("aria-hidden", "true");
    avatar.textContent = "✳";
    article.append(avatar);
  }
  const bubble = document.createElement("p");
  bubble.textContent = text;
  article.append(bubble);
  messages.append(article);
  messages.scrollTop = messages.scrollHeight;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const message = input.value.trim();
  if (!message) return;
  addMessage(message, "user");
  input.value = "";
  sendButton.disabled = true;
  statusLine.textContent = "Thinking…";
  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message }),
    });
    const data = await response.json();
    addMessage(data.reply || data.error || "I couldn't reply just now.", "assistant");
    statusLine.textContent = data.demo ? "Demo mode · Add an API key for live AI replies." : "Replies may be wrong. This project is not a clinician.";
  } catch {
    addMessage("I couldn't reach the local server. Check that it is running and try again.", "assistant");
    statusLine.textContent = "Connection problem";
  } finally {
    sendButton.disabled = false;
    input.focus();
  }
});

clearButton.addEventListener("click", () => {
  messages.replaceChildren();
  addMessage("Hi! I can share general wellness information. What would you like to learn?", "assistant");
  statusLine.textContent = "Replies may be wrong. This project is not a clinician.";
  input.focus();
});
