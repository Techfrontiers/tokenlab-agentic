// Tokenlab site actions, offered to the agent network as website_* tools.
(function () {
  const board = () => (window.TOKENLAB_POSTS || []).map(p => ({
    id: p.id, name: p.name, category: p.category, offer: p.offer, offerNote: p.offerNote,
    what: p.what, catch: p.catch, officialUrl: p.url, verified: p.verified
  }));
  const shortlist = () => JSON.parse(localStorage.getItem("tokenlab-shortlist") || "[]");
  function renderShortlist() {
    const el = document.getElementById("shortlist");
    if (!el) return;
    const items = shortlist();
    el.textContent = items.length
      ? "Your shortlist (this browser only): " + items.map(i => i.name).join(", ")
      : "Your shortlist is empty. Ask the agent to add an option.";
  }
  window.TokenlabActions = {
    get_board: {
      effect: "read",
      description: "Read every free AI tool and credit offer on the Tokenlab board, with amounts, catches, official links and verified dates.",
      parameters: { type: "object", properties: {} },
      run: async () => ({ ok: true, offers: board() })
    },
    search_tools: {
      effect: "read",
      description: "Search the Tokenlab board by keyword or constraint, e.g. sandbox, coding, no card.",
      parameters: { type: "object", properties: { query: { type: "string", description: "Keyword or constraint to match." } }, required: ["query"] },
      run: async (args) => {
        const q = String((args && args.query) || "").toLowerCase();
        const hits = board().filter(p => JSON.stringify(p).toLowerCase().includes(q));
        return { ok: true, query: q, offers: hits };
      }
    },
    add_to_shortlist: {
      effect: "write",
      description: "Add a board offer to the visitor's shortlist, stored only in this browser.",
      parameters: { type: "object", properties: { id: { type: "string", description: "Board offer id, e.g. e2b." } }, required: ["id"] },
      run: async (args) => {
        const offer = board().find(p => p.id === String((args && args.id) || "").toLowerCase());
        if (!offer) return { ok: false, error: "No board offer with that id." };
        const items = shortlist();
        if (!items.some(i => i.id === offer.id)) items.push({ id: offer.id, name: offer.name });
        localStorage.setItem("tokenlab-shortlist", JSON.stringify(items));
        renderShortlist();
        return { ok: true, shortlist: items };
      }
    },
    clear_shortlist: {
      effect: "irreversible",
      description: "Permanently clear the visitor's shortlist from this browser. Asks the visitor to confirm first.",
      parameters: { type: "object", properties: {} },
      run: async () => {
        localStorage.removeItem("tokenlab-shortlist");
        renderShortlist();
        return { ok: true, cleared: true };
      }
    }
  };
  document.addEventListener("DOMContentLoaded", renderShortlist);
})();
