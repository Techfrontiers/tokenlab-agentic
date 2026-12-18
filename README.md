# Tokenlab — an open agentic website

Tokenlab (https://tokenlab.cv) is a board of free AI tools and credits, tested first-hand by a human, with the fine print stated plainly. For the Open Agentic Web Challenge it is also an **open agentic website**: it publishes its agent network as open JSON and runs it in the visitor's browser.

## How it works

- `agent-manifest.json` — the public manifest: network name, front agent, router, peer policy, site actions. Served with CORS `Access-Control-Allow-Origin: *` so other agentic websites can discover and call it.
- `tokenlab.network.json` — the agent network definition (data only): `tokenlab_assistant` with instructions to answer only from board data, always state the catch and verified date, and give only official links.
- `runtime/runtime.js` — a small self-contained browser runtime. It loads the manifest and network, runs the front agent on the visitor's own LLM key (Mozilla Otari, OpenRouter, or OpenAI), and dispatches `website_*` tool calls to the site actions. The key is stored only in the visitor's browser and sent only to the provider they chose.
- `site-actions.js` — grounded capabilities: `get_board` and `search_tools` (read), `add_to_shortlist` (write, visitor-local), `clear_shortlist` (irreversible, asks for confirmation first).
- No key? The site runs in a clearly labelled demo mode using the same actions, so anyone can try it.
- No backend, no accounts, no referral links, no sign-ups performed for visitors. The shortlist never leaves the visitor's browser.

## Run it yourself

Serve this folder over HTTPS (or localhost) with CORS `*` on the JSON files, open `index.html`, and ask the agent what free credits you can get without a card. Add your own API key in AI model settings for the full agent.

## License

MIT. Board content © SYDEAR.

## Conformance

Checked 18 December 2026 with the official checker (`node conformance/check_site.mjs https://tokenlab.cv/` from cognizant-ai-labs/agentic-web): **Result: PASS** — files and page meet the Stage 1 criteria (S1–S2, M1–M5, L1, N1–N12, F1, R1, P1, P3–P6). P2 was skipped because no `CONFORMANCE_OTARI_API_KEY` was set, so a real model accepting the page's request was not confirmed by the checker.
