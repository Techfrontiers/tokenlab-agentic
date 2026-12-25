// Tokenlab browser runtime: loads the published agent network JSON, runs the
// front agent in the visitor's browser on the visitor's own LLM key, and
// dispatches website_* tool calls to the site actions. No server involved.
(function () {
  const PROVIDERS = {
    otari: { label: "Mozilla Otari", base: "https://api.otari.ai/api/v1", model: "alibaba/qwen3.8-flash" },
    openrouter: { label: "OpenRouter", base: "https://openrouter.ai/api/v1", model: "openai/gpt-4o-mini" },
    openai: { label: "OpenAI", base: "https://api.openai.com/v1", model: "gpt-4o-mini" }
  };
  let network = null, frontAgent = null;
  const history = [];

  const $ = (id) => document.getElementById(id);
  function say(role, text) {
    const log = $("chat-log");
    const div = document.createElement("div");
    div.className = "msg " + role;
    div.textContent = text;
    log.appendChild(div);
    log.scrollTop = log.scrollHeight;
    return div;
  }

  async function loadNetwork() {
    const manifest = await (await fetch("agent-manifest.json")).json();
    const entry = manifest.networks[0];
    network = await (await fetch(entry.hocon.replace("./", ""))).json();
    frontAgent = network.tools.find(t => t.name === entry.front_man);
    const list = $("agent-list");
    for (const t of network.tools.filter(t => t.function)) {
      const li = document.createElement("li");
      li.innerHTML = "<strong></strong> — <span></span>";
      li.querySelector("strong").textContent = t.name;
      li.querySelector("span").textContent = (t.function && t.function.description) || "";
      list.appendChild(li);
    }
  }

  function settings() {
    return {
      provider: $("provider").value,
      key: $("api-key").value.trim(),
      model: $("model").value.trim()
    };
  }

  function toolDefs() {
    const defs = Object.entries(window.TokenlabActions).map(([name, a]) => ({
      type: "function",
      function: { name: "website_" + name, description: a.description, parameters: a.parameters }
    }));
    const reviewer = network && network.tools.find(t => t.name === "shortlist_reviewer");
    if (reviewer) defs.push({ type: "function", function: { name: "shortlist_reviewer", description: reviewer.function.description, parameters: reviewer.function.parameters } });
    return defs;
  }

  function confirmAction(name, args) {
    return new Promise((resolve) => {
      const dlg = $("confirm-dialog");
      $("confirm-text").textContent = "The agent wants to run " + name + " with " + JSON.stringify(args) + ". Allow it?";
      dlg.showModal();
      const done = (v) => { dlg.close(); cleanup(); resolve(v); };
      const onYes = () => done(true), onNo = () => done(false);
      const onCancel = (e) => { e.preventDefault(); done(false); };
      function cleanup() {
        $("confirm-yes").removeEventListener("click", onYes);
        $("confirm-no").removeEventListener("click", onNo);
        dlg.removeEventListener("cancel", onCancel);
      }
      $("confirm-yes").addEventListener("click", onYes);
      $("confirm-no").addEventListener("click", onNo);
      dlg.addEventListener("cancel", onCancel);
    });
  }

  async function runTool(name, args) {
    if (name === "shortlist_reviewer") {
      const board = await window.TokenlabActions.get_board.run({});
      return { ok: true, reviewer: "shortlist_reviewer", request: (args && args.request) || "", board: board.offers, note: "Review the shortlist against this board data: flag catches and verified dates, recommend the safest first claim." };
    }
    const actionName = name.replace(/^website_/, "");
    const action = window.TokenlabActions[actionName];
    if (!action) return { ok: false, error: "Unknown tool " + name };
    if (action.effect === "irreversible") {
      const allowed = await confirmAction(name, args);
      if (!allowed) return { ok: false, error: "Visitor declined. The action did not run." };
    }
    return await action.run(args || {});
  }

  async function chatWithModel(text) {
    const s = settings();
    const base = PROVIDERS[s.provider].base;
    history.push({ role: "user", content: text });
    const messages = [{ role: "system", content: frontAgent.instructions }, ...history];
    for (let step = 0; step < 5; step++) {
      const res = await fetch(base + "/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": "Bearer " + s.key },
        body: JSON.stringify({ model: s.model || PROVIDERS[s.provider].model, messages, tools: toolDefs(), tool_choice: "auto" })
      });
      if (!res.ok) throw new Error("Model request failed (" + res.status + "). Check your key and model.");
      const data = await res.json();
      const msg = data.choices[0].message;
      messages.push(msg);
      if (msg.tool_calls && msg.tool_calls.length) {
        for (const call of msg.tool_calls) {
          let args = {};
          try { args = JSON.parse(call.function.arguments || "{}"); } catch (e) {}
          say("tool", "Agent calls " + call.function.name + " " + JSON.stringify(args));
          const result = await runTool(call.function.name, args);
          messages.push({ role: "tool", tool_call_id: call.id, content: JSON.stringify(result) });
        }
        continue;
      }
      history.push({ role: "assistant", content: msg.content || "" });
      return msg.content || "(empty reply)";
    }
    return "The agent took too many steps. Try a shorter request.";
  }

  // Keyless demo mode: the same actions, driven by simple intent matching, so
  // the site is useful before a visitor adds a key. Clearly labelled as demo.
  async function chatDemo(text) {
    if (/clear/i.test(text)) {
      const r = await runTool("website_clear_shortlist", {});
      return r.ok ? "Shortlist cleared." : r.error;
    }
    if (/review|compare/i.test(text)) {
      say("tool", "Demo mode calls shortlist_reviewer {}");
      const r = await runTool("shortlist_reviewer", { request: text });
      let saved = [];
      try { saved = JSON.parse(localStorage.getItem("tokenlab-shortlist") || "[]"); } catch (e) {}
      if (!saved.length) {
        return "shortlist_reviewer (demo mode): Your shortlist is empty. Add an offer first (for example: \"Add E2B to my shortlist\"), then ask me to review it.";
      }
      const matched = saved.map(s => r.board.find(b => b.id === s.id) || s);
      const lines = matched.map(p => "- " + p.name + ": " + (p.offer || "") + (p.offerNote ? " " + p.offerNote : "") + (p.catch ? " | Catch: " + p.catch : "") + (p.verified ? " (verified " + p.verified + ")" : ""));
      return "shortlist_reviewer (demo mode, no model):\n" + lines.join("\n") + "\nTip: check each catch and official link before claiming. Add your own API key in AI model settings for full multi-agent comparison.";
    }
    const add = text.match(/add\s+(\w+)/i);
    if (add) {
      const r = await runTool("website_add_to_shortlist", { id: add[1].toLowerCase() });
      return r.ok ? "Added. Your shortlist: " + r.shortlist.map(i => i.name).join(", ") : r.error;
    }
    say("tool", "Demo mode calls website_get_board {}");
    const r = await runTool("website_get_board", {});
    const lines = r.offers.map(p => "- " + p.name + ": " + p.offer + " " + p.offerNote + ". Catch: " + p.catch + " Official: " + p.officialUrl + " (verified " + p.verified + ")").join("\n");
    return "From the Tokenlab board (demo mode, no model):\n" + lines + "\nAdd your own API key in AI model settings for the full agent.";
  }

  async function send() {
    const input = $("chat-input");
    const text = input.value.trim();
    if (!text) return;
    input.value = "";
    say("user", text);
    const pending = say("assistant", "Working…");
    try {
      const reply = settings().key ? await chatWithModel(text) : await chatDemo(text);
      pending.textContent = reply;
    } catch (e) {
      pending.textContent = "Something went wrong: " + e.message;
    }
  }

  document.addEventListener("DOMContentLoaded", async () => {
    await loadNetwork();
    const saved = JSON.parse(localStorage.getItem("tokenlab-settings") || "{}");
    if (saved.provider) $("provider").value = saved.provider;
    if (saved.key) $("api-key").value = saved.key;
    if (saved.model) $("model").value = saved.model;
    $("provider").addEventListener("change", () => { $("model").value = PROVIDERS[$("provider").value].model; });
    $("key-save").addEventListener("click", () => {
      localStorage.setItem("tokenlab-settings", JSON.stringify(settings()));
      say("assistant", "Settings saved in this browser only. Your key goes only to the provider you chose.");
    });
    $("chat-send").addEventListener("click", send);
    $("chat-input").addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } });
    document.querySelectorAll("[data-sample]").forEach(btn =>
      btn.addEventListener("click", () => { $("chat-input").value = btn.dataset.sample; send(); }));
    say("assistant", "Hi, I'm the Tokenlab assistant. Ask me what free AI credits you can get without a card, or add an offer to your shortlist. Add your own API key in AI model settings for the full agent; without one I run in demo mode.");
  });
})();
