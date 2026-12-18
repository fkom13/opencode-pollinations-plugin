# 📋 Changelog — OpenCode Pollinations Plugin

All notable changes to this project are documented here.
Format: [Keep a Changelog](https://keepachangelog.com/en/1.0.0/). Versioning: [SemVer](https://semver.org/).

> **Availability notice (November 2026, documentation only):** The Pruna P-Video Playground backing `gen_video_free` no longer exists. This tool may remain bundled in published v6.5.5 but no longer works and is removed in v7. Changelog entries below are historical, not current availability claims. `gen_edit_image_free` remains available and authenticated `polli_gen_video` may cost Pollen.

---

## [7.1.0] — 2026-12-18

### Added

- The image tool now offers model-declared output formats and GIF frame controls from the Pollinations catalog, including animated Sunburst GIF when advertised. Existing default image calls remain supported. The plugin does not assume all models support SVG or GIF.
- CI exercises installer compatibility and the native OpenCode host at both 2.2.5 and 2.6.4; the legacy v1 setup remains available.

### Fixed

- The OpenCode installer preserves JSONC comments, existing plugin entries and version pins; it refuses ambiguous mixed v1/v2 configuration instead of deleting an entry.
- Cost estimates honor explicit per-generation pricing and account for required safety checks and paid options. Unpriced costs are no longer treated as zero. Confirmation is a plugin-local safeguard, not an upstream spending cap.
- Image-related HTTPS downloads use a bounded redirect policy and do not forward authorization headers to a different origin.

## [7.0.1] — 2026-11-09

Documentation and configuration-manager parity hotfix (no changes to media generation or model proxy). All six README languages now describe `polli_decision`, `polli_config`, the full v7 command/configuration surface, billing restrictions and concrete JSON examples. The technical manual includes the decision schema and native terminal command map. The agent-facing `polli_config` now exposes Community model visibility, Managed Agent enablement and local budget, and validated timeout overrides/reset, matching v7 native command capabilities. Isolated regression tests prevent invalid configuration writes and key disclosure.

## [7.0.0] — 2026-11-09

### Release certification (2026-11-09)

- GitHub Support lifted the erroneous billing lock on the fkom13 account; official GitHub Actions now run successfully.
- Five-platform/Node regression and package jobs passed: Ubuntu 18/20/22, Windows 22 and macOS 22. Actual native OpenCode v2.2.5 startup, provider and command registration passed on Windows/macOS; a Windows NTFS ACL security gate passed for isolated synthetic credentials.
- Keyless creator utilities gen_palette, gen_qrcode and gen_diagram generated verified SVG/PNG outputs on Linux, Windows and macOS without a Pollinations key. Mermaid diagram rendering uses the external free Mermaid.ink service.
- Real authenticated OpenCode v1/v2 model-to-tool loops passed on Linux; interactive model-to-tool execution was not independently verified on Windows/macOS. External provider capacity, quotas and paid model compatibility remain outside the scope of deterministic CI.
- The v7 package is an independently maintained community integration linked from the official Pollinations README, not a Pollinations-maintained official release.

### QA evidence and current limitations (2026-11-08)

- **Real native tool loops:** OpenCode v1.19.5 and v2.2.5 successfully executed `gen_palette`, supplied the result back to the model, and received a correct reply. Native v2 tool feedback passed for Qwen 3.8 Flash, GLM 5.3 Flash, DeepSeek V4.1 Flash 1017, Gemini 3.8 Flash, Claude Haiku 5.5 and Kimi K3.1 Pro.
- **Reasoning:** Qwen, GLM, DeepSeek and Kimi provided genuine structured reasoning in native v2, separate from user-facing text. Not all providers expose internal reasoning.
- **Agents and other providers:** A Pollinations model invoked `polli_agent` and used a real hosted Title Generator result. The separate OpenCode `opencode/beam-free` provider executed the same plugin's local `gen_palette`.
- **Budget confirmation:** A paid `polli_decision` call was blocked with paid tools off; with temporary isolated permission, it required a Cost Guard confirmation ticket, and `polli_gen_confirm` returned a real structured decision. The isolated setting was reset.
- **Discontinued free video:** `gen_video_free` was removed because the former personal Pruna P-Video Playground is no longer available. The no-key `gen_edit_image_free` remains. Historical changelog references are not current availability promises.
- **Verified file formats:** 3D can return valid GLB **or PLY**; a binary PLY was observed and persisted correctly. No universal GLB guarantee. RMBG now defaults to BGNinja anonymous, with legacy BGEraser and optional ClearBackdrop-key fallbacks.
- **Remaining limitations:** OpenCode v2 headless `run` may hang even with the plugin disabled; native server/API tool loops succeeded. The previous 115-model text sampling yielded 110 genuine responses, 2 fallback-only, 2 audio-specialized, and 1 timeout. These results do not prove every modality/tool feature on every model.

### 🔁 OpenCode v1 + v2 dual-stack

- **One package, two host generations** — the independently maintained community plugin (linked by Pollinations) keeps the legacy v1 server/plugin contract while adding an OpenCode v2 adapter through `@opencode/plugin`. Shared models, tools, billing and safety logic remain single-source.
- **Native v2 provider lifecycle** — cached/free fallback models register immediately, then the live Pollinations catalog refreshes asynchronously without blocking OpenCode startup.
- **Native `/poll` on v2** — slash commands are registered through the v2 server command API. The experimental external TUI extension was removed after reproducing `Keymap.Provider is missing`; no parallel TUI plugin is shipped.
- **Installer generation detection** — fresh installs use v1 `plugin` or v2 `plugins` automatically while preserving an explicit existing generation.
- **Validated on real hosts** — OpenCode 1.18.33 and 2.0.19 both load the same package build; chat, tools and Managed Agent delegation were exercised end-to-end on both.

### 🌐 Community models & dynamic catalog

- **Community models are explicit metadata** — no slash-name heuristic. Reliable community text models can enter the normal chat catalog only when the live entry advertises `tools: true`.
- **Configurable exposure** — `/poll config community on|off`, enabled by default.
- **Agent backwards compatibility** — hosted `agent: true` model IDs remain available in OpenCode if tool-compatible, while the separate `polli_agent` tool enforces a local Agent budget. Direct hosted-agent chat has no such local guard.

### 🤖 Managed Agent delegation

- **`polli_agent`** — explicit budget-aware hosted-agent delegation for OpenCode v1/v2; `/poll agents [search]` lists agents. Direct agent model selection remains for backwards compatibility.
- **Dedicated Agent budget** — `managedAgents.budget` / `/poll config agent_budget <pollen>` provides an independent local per-run safety envelope (default 0.60 🌻). `managedAgents.enabled` / `/poll config agents on|off` controls exposure.
- **Conservative estimator** — hosted Prompt Agents are estimated against the Pollinations runtime ceiling of 8 model steps / 16 tool calls, cumulative context growth and an unknown-tool reserve. Runtimes without an exposed base model are treated as unknown and forced through confirmation.
- **Honest safety semantics** — Agent budget is a plugin-local Cost Guard threshold, not a server-side hard spending cap and does not alter the account key budget.
- **Real validation** — a Title Generator Managed Agent was delegated directly and through OpenCode v1/v2. The v2 Luna → `polli_agent` → GPT-5-nano child → Luna chain completed on Quest (`meter_source=tier`).

### 🛡️ Cost Guard & billing safety

- **Generic confirmation dispatcher** — `polli_gen_confirm` resolves pending tools through the shared Tool Registry instead of a hard-coded list, so new guarded tools can be resumed without bespoke dispatch code.
- **STT protection** — transcription resolves live model aliases, measures audio duration with ffprobe where possible, uses live `promptAudioSeconds` pricing and participates in `paid_only` + confirmation protection.
- **Correct text category** — `polli_web_search` uses text-model pricing metadata instead of the legacy audio-category workaround.
- **XDG-isolated pending tickets** — confirmation state follows the active Pollinations config root, preventing v1/v2 cross-talk.

### 🔐 Auth & free routing

- **v2 credential isolation** — Linux config/auth discovery honors XDG roots, so an isolated v2 installation no longer silently inherits v1 credentials.
- **Device login verified** — browser device flow hot-loads and persists the v2 account key without exposing it in configuration output.
- **Free means free** — `free/*` routing resolves before quota/account checks, so `free/openai-fast` remains usable anonymously even when no account key exists or an old key is invalid.

### 🌍 Docs, packaging & validation

- English, French, Spanish, German, Italian and Chinese runtime strings and README files describe the v7 dual-stack, Community and Managed Agent behavior.
- `TECHNICAL_MANUAL.md` documents the shared-core architecture and `docs/TECHNICAL_MANUAL.md` is synchronized.
- Package dry-run contains `dist/index.js`, `dist/v2.js` and `dist/tools/pollinations/polli_agent.js`, with no external `dist/tui.js`.
- Full test chain, v7 compatibility contracts, i18n parity and UX vocabulary guards pass before publication.

## [6.5.5] — 2026-09-10

### 🆓 Free media tools

- **Resilient RMBG** — `remove_background` is now strictly no-key: bgeraser reverse first, then ClearBackdrop as the single free fallback. BackgroundCut support, local BackgroundCut key storage/rotation and the `rmbg_keys` tool are removed from the active runtime.
- **Free P-Video recalibration** — `gen_video_free` exposes the verified playground contract: 1–10 s output, 720p/1080p, 24/48 fps, seven aspect ratios, seed, draft, prompt upsampling, save-audio, optional first-frame image and optional audio. Quota/availability is read live per IP.
- **Free image gen/edit expansion** — `gen_edit_image_free` supports 1–3 edit images, complete aspect-ratio controls, generation-only custom dimensions (256–1440, multiples of 16), seed, prompt upsampling and edit turbo, with live per-IP quota.
- **Reverse image tools hardened** — `object_remover`, `image_upscaler` and `image_enhancer` use the shared Artifact Core for input/output validation and real extension persistence.

### 📦 Artifact resilience

- **Magic bytes are authoritative** — JPEG/PNG/WebP/MP4/WebM outputs are persisted according to their real bytes instead of an upstream filename or guessed Content-Type. This fixes reverse-tool JPEG responses previously saved as `.png`.
- **Same-job recovery only** — async free video polling never blindly submits a replacement generation when the original job is ambiguous or slow.
- **Clean builds** — the npm build now removes `dist/` before TypeScript compilation so deleted tools cannot survive as stale publish artifacts.

### 🌍 Docs & i18n

- Runtime descriptions, onboarding and free-tool status text are aligned across **English, French, Spanish, German, Italian and Chinese**.
- All six READMEs document the current no-key tools, live quota behavior and verified P-Video limits.
- `TECHNICAL_MANUAL.md` now reflects v6.5.x routing/retry semantics, current config paths, Artifact Core behavior and the no-key RMBG chain. Historical audit/migration documents remain unchanged as historical evidence.

### 🧪 Validation

- Verified experimentally that submitting P-Video with `duration=12` still returns approximately **10.04 s**, so the public free tool enforces 1–10 s.
- Final 6.5.5 validation passed: 102 base + 185 v6.5 contract + 108 i18n assertions, 0 UX vocabulary violations; clean-build tarball contains 129 files with no removed RMBG runtime artifacts or detected secret patterns.

## [6.5.1] — 2026-08-30

### Convergence fixes

- **Quest-only safety** — legacy `alwaysfree` now migrates to `quest_only`: check the Quest floor first, then fall back to the Free Universe without intentionally routing to the Paid wallet.
- **Paid reserve** — `thresholds.wallet` remains the wallet floor in `paid` mode, including an explicit zero value.
- **Native reasoning** — preserve `reasoning_content`, `reasoning`, and `reasoning_details` as structured fields separate from `content`; derive effort variants from live registry capabilities.
- **Dynamic 3D** — inject live 3D models, access, modalities, and pricing into the tool description from the Model Registry.
- **Developer discovery** — `polli_beta_discovery` is hidden by default and exposed only with `enableDeveloperTools: true`.
- **Vocabulary** — remove obsolete daily/free-quota wording from runtime model descriptions.
- **Validation** — 380 offline/contract/i18n/vocabulary assertions pass; npm package contents validated before publication.

## [6.5.0] — 2026-08-14

### 🔒 Reliability & safety

- **Double-billing fix (chat)** — the proxy no longer re-submits a request after a client timeout, abort, network error or ambiguous 5xx/520. Only 429 is retried, conservatively. (`classifyRetry`, Phase 3 R1.)
- **Bounded timeouts everywhere** — quota fetch (10s), STT download (60s), OpenAPI discovery (10s), music (duration+60s), `httpsGet` per-call clamped 10s–3600s.
- **Model Registry real refresh** — lazy TTL refresh on every read path, coalesced concurrent refreshes, offline static fallback preserved. Long sessions now converge to the live catalog.

### 🧠 Model compatibility

- **Reasoning normalization** — DeepSeek/Kimi `reasoning_content` and Qwen `reasoning`/`reasoning_details` are preserved as native structured fields, separate from `content`; OpenCode can select live-advertised reasoning efforts without reasoning-text leakage. `usage.completion_tokens_details.reasoning_tokens` is preserved.
- **Kimi tool calls** — top-level `tool_calls[].name:null` parasite removed; `function.name` is canonical. `message.tools:null` ignored.
- **Video canonical endpoint** — tools now use `/video/{prompt}` (SDK/CLI route).

### 💰 Billing & BYOP

- **Quest/Paid semantics** — new modes: `quest` (QUEST_PREFERRED, default), `quest_only` (QUEST_ELIGIBLE_ONLY, best-effort), `paid` (PAID_ALLOWED), `manual`. Legacy `alwaysfree`→`quest_only`, `pro`→`paid` migrated automatically.
- **Tier/refill purge** — `KNOWN_REFILLS`, `deduceAllowance*`, `TIER_INFO` table, `refillOverride`, `questStashInFreeMode` removed (hourly refill no longer exists upstream). Thresholds are now absolute pollen floors.
- **Honest docs** — strict Quest-only is not guaranteed upstream; a Paid (pack) debit can still occur in a race.

### 🧰 Tool execution architecture

- **Tool Capability Registry** — declarative, capability-centric (endpoint, execution mode, retry policy, recovery, backend overrides). Model Registry stays model-centric.
- **Timeout hierarchy** — per-call > model override > capability > global; configurable via `/poll config timeouts.*`; new `timeout_seconds` arg on image/video/3D.
- **Artifact core** — magic-bytes detection (JPEG/PNG/GLB/MP4/WebM/MP3…) and extension-follows-real-bytes saving (fixes b64-edit JPEG-saved-as-PNG).
- **Structured errors** — single parser for the `{success,code,details}` envelope; `upstreamHost`/`upstreamBody` never exposed to users.

### 🧊 3D

- **`polli_gen_3d`** — trellis-2 (default, ~0.24 🌻 low) and hyper3d-rodin (~0.10 🌻, paid_only). GLB validated by magic bytes. No auto-resubmit on timeout; same-seed cache recovery.

### 🧪 Testing

- New v6.5 contract suite `scripts/tests/test-v65.cjs` (96 offline tests): retry no-double-submit, reasoning normalization on live fixtures, registry TTL/refresh/offline/coalescing, TCR precedence/clamp, artifact magic bytes, billing migration, structured errors.
- Full chain: 101 unit + 96 v6.5 + 108 i18n — all green.

### 📚 Docs

- `docs/V65_MIGRATION.md`, implementation & test reports. READMEs updated in 3 languages (Quest/Paid + modes).

---

## [6.4.10] — 2026-07-30

### 🐛 Bug fixes (P0)

- **Model display** — Use API `title` field as display name instead of `description` (PR #12692 upstream). Affects: OpenCode model selector, `/poll models`, `/poll pricing`.
- **Fallback** — Default free fallback changed from `free/mistral` (removed upstream) to `free/openai-fast` (only remaining legacy free model).
- **Paid-only guard** — Unified `pollinations-paid-models.json` path via `getConfigDir()` (was hardcoded `~/.pollinations` in proxy, XDG in config).
- **Safety Net 502** — Added HTTP 502 to enterprise fallback conditions (upstream PR #12814 remaps provider 429 → 502).
- **`/poll usage` split** — Fixed Quest/Paid calculation: was double-counting `tierRemaining` and re-fetching all quest claims, causing Paid to always show ~0. Now uses quota.ts pre-computed `questStash` + `walletBalance`.
- **`/poll infos`** — Removed phantom tier display (API no longer returns `tier` in `/account/profile`).

### 🌍 i18n

- Added 3 missing `tier.condition.*` keys (`under_review`, `default`, `quests`) in all 6 locales.

### 🛠 Internal

- `PollinationsModel` interface: added `title?`, `brand?` fields.
- Fetcher extracts `title` and `brand` from API.
- Removed dead `fetchAccountJson` helper from commands.ts.
- Live API test suite: `scripts/tests/test-api-live.cjs` (102 assertions).
- GencodeDoc ignore rules updated (`.gencodedoc`, workspace file, `.tgz`).

---

## [6.4.9] — 2026-07-17

### 🛠 Quality / Packaging / CI

- **`package.json`** — Removed VS Code leftovers (`engines.vscode`, `activationEvents`, `contributes`). Clean OpenCode plugin metadata, `engines.node >= 18`, keywords, homepage/bugs.
- **`bin/setup.js`** — Restored CLI setup (`npx opencode-pollinations-plugin`) to inject the plugin into `~/.config/opencode/opencode.json` (`--check`, `--help`).
- **`files`** — Publish `dist` + `bin` + README + LICENSE only.
- **CI** — GitHub Actions workflow (Node 18/20/22): build, unit tests, i18n parity, `npm pack` sanity.
- **Tests** — Expanded offline suite: packaging hygiene, quota unit helpers, tools registry, proxy cleanliness, security remote checks; dedicated `test:i18n`.

### 🐛 Bug fixes

- **`index.ts`** — Fixed missing `net` import / `@ts-ignore` on proxy port (`AddressInfo`).
- **`proxy.ts`** — Removed temporary VISION DEBUG log spam from hot path.
- **Model fetcher** — Unified `/models` + `/video/models` + `/3d/models` + `/embeddings/models` (categories `3d` / `embedding` / `realtime`).
- **Quota** — Exported pure helpers (`tierMetaForAllowance`, `calculateResetInfo`, `getKnownRefills`) for reliable unit tests.
- **Security** — Sanitize git remote (no embedded PAT in URL); ignore/secrets hygiene reinforced.

### 🌍 Docs & i18n (6 languages)

- Free tools strings no longer leak French into en/es/de/it/zh.
- `remove_background` described as rmbg/bgeraser free path.
- Onboarding lists all free tools + `/poll login`.
- `/poll models` categories include 3D, embeddings, realtime.
- README onboarding aligned with v6.4.9 packaging.

---

## [6.4.8] — 2026-07-14

### 📚 README 6 langues — Outils libres ajoutés

- `object_remover`, `image_upscaler`, `image_enhancer` ajoutés dans les 6 README
- `remove_background` description mise à jour (rmbg bgeraser.com)

---

## [6.4.7] — 2026-07-14

### ✨ 3 nouveaux outils libres standalone + suppression cut

- **`object_remover`** — Suppression d'objets par prompt (objectremover.com). Appel direct depuis l'IP utilisateur, gratuit.
- **`image_upscaler`** — Agrandissement 2x/4x (imgupscaler.com). Gratuit.
- **`image_enhancer`** — Amélioration IA ( débrutage, netteté, restauration). Gratuit.
- **`remove_background`** — Provider par défaut passe de `cut.esprit-artificiel.com` à `imgtools/rmbg` (bgeraser.com). `cut` supprimé définitivement.
- **`gen_edit_image_free` + `gen_video_free`** — Toast indicatif du quota restant (ex: "16/20/j").

### 🔧 Core

- **`crypto.ts`** (imgtools) — Correction buf AES-GCM : `IV||CIPHERTEXT||TAG` au lieu de `IV||TAG||CIPHERTEXT`. Les outils encryp (ruo, enhance) fonctionnent maintenant.
- **`toast.ts`** — Flag `freeTool: true` : les toasts des outils gratuits n'affichent plus le quota Polliniations.
- **`toast.ts`** — `getQuotaStatus(true)` en live (pas de cache 30s) pour les toasts.
- **`quota.ts`** — `paidPollen = total - tierRemaining - questStash`. Correction du montant affiché dans le toast.
- **`commands.ts`** — `/poll help` dynamique + i18n (12 paramètres config).
- **`tier-info.ts`** — Retiré Microbe et Anonymous du tableau visible.

### 🌍 Locales (6 langues)

- `connect_response.tools_intro` + `commands.infos.features_free` mis à jour avec les 4 nouveaux outils.
- Clés de traduction ajouté pour les messages d'erreur des outils libres.
- Liens resources : Dashboard (`enter.polliniations.ai`) + Plugin GitHub.

---

## [6.4.3] — 2026-07-14

### ✨ Quest stash + Community filtering + Safety Net

- **`quota.ts`** — `questStash` dans `QuotaStatus` + `fetchQuestStash()` exporté. Toast 3 composants : refill + stash + paid.
- **`config.ts`** — Nouveau paramètre `questStashInFreeMode` (défaut `true`). Le stash Quest s'additionne au refill pour le Safety Net `alwaysfree`.
- **`proxy.ts`** — Safety Net lit `questStashInFreeMode` et compte le stash dans le calcul du seuil.
- **`generate-config.ts`** — `m.tools !== true` (rejette `undefined`). Plus aucun modèle Community dans le menu OpenCode. Reasoning via `capabilities.includes('reasoning')`.
- **`worker.ts`** — Badge `[👥]` sur les modèles Community dans `/poll models` et les descriptions d'outils.
- **`commands.ts`** — `/poll config questStashInFreeMode <true/false>` + affichage dans le tableau.
- **`polli_config.ts`** — L'agent peut lire/modifier `questStashInFreeMode`.

---

## [6.4.2] — 2026-07-14

### 🔧 refillOverride — correction manuelle du refill horaire

- **`quota.ts`** — `deduceAllowanceFromApi()` analyse 7 jours d'usage (`/account/usage?days=7`) avec pagination cursor-based pour déduire le refill Quest Pollen
- **`config.ts`** — Nouveau champ `refillOverride` (0.01/0.15/0.4/0.8/10 ou `auto`) pour forcer le refill quand la déduction automatique sous-estime
- **`commands.ts`** — `/poll config refillOverride <valeur>` + affichage dans le tableau `/poll config`
- **`polli_config` tool** — L'agent peut lire/modifier `refillOverride` via `action: update`

### Priorité de résolution du refill
1. `balanceRes.allowance` (PR #12449 — natif, futur)
2. `config.refillOverride` (manuel, immédiat)
3. `deduceAllowanceFromApi()` (automatique, 7 jours)

---

## [6.4.1] — 2026-07-14

### 🔧 Stopgap — Quota fix post-removal of `tier` from API profile

Pollinations removed `tier` and `nextResetAt` from `/account/profile` (commit #10255, PR #7618).
The plugin no longer crashes on `/poll usage` — the hourly refill is now deduced from usage data.

- **`quota.ts` — Refonte complète de `getQuotaStatus()`**
  - `/account/profile` n'est plus appelé (les champs `tier`/`nextResetAt` ne sont plus retournés)
  - L'allowance horaire est déduite depuis `/account/usage` (analyse `meter_source == 'tier'` sur 24h)
  - Compatible avec le futur format de `/account/balance` (PR #12449 : `allowance`/`pack` natifs)
  - La pagination `offset` est remplacée par `before_event_id` (cursor-based, aligné sur l'OpenAPI v0.3.0)
  - `calculateResetInfo()` calcule la prochaine heure :00 UTC localement (n'attend plus `nextResetAt`)
- **`tier-info.ts`** — Conditions de progression mises à jour (Quêtes au lieu de dev-points/Publish app)
- **`formatQuotaForToast()`** — Affiche "Quest"/"Paid" au lieu de "Tier"/"Wallet"

> ℹ️ PR #12449 (pollinations/pollinations) exposera `allowance`/`pack` directement dans `/account/balance` — le plugin basculera automatiquement. Voir `docs/AUDIT_TIERS_2026-07-14.md`.

---

## [6.4.0] — 2026-07-01

### ✨ Split Quête / Payé reconstruit (croisement de données)

- **`/poll usage` affiche désormais le split Quest Pollen / Paid Pollen**, reconstruit par **croisement de données exactes** (l'API ne l'expose pas directement — le split live est réservé à la session dashboard) :
  - Quêtes réclamées (bucket `tier`) via `/account/quests` (exact)
  - − consommation `meter_source == 'tier'` depuis la date du 1er claim via `/account/usage` (exact)
  - + plancher horaire de l'heure en cours (seul terme approximatif, ≤ refill du tier)
  - Payé = Total − Quêtes
- Précision validée au centime face au dashboard (ex. Flower : Quêtes ~11.40 · Payé ~14.17 · Total 25.57). Le préfixe `~` assume le plancher horaire (≤0.4 sur Flower).
- Rappel de la règle de facturation (issue de `deduction.ts`) : les modèles réguliers puisent dans le **tier (Quêtes)** en priorité, les modèles `paid_only` 💎 puisent **toujours** dans le **pack (Payé)**.

> ℹ️ Une feature request a été ouverte côté Pollinations (issue #11203) pour exposer le split `tier`/`pack` directement aux clés API. Dès disponible, le plugin basculera sur la donnée native.

---

## [6.3.0] — 2026-07-01

### ✨ Nouvelles Fonctionnalités

- **🎯 Quêtes (Gamification Pollinations)** : Nouvel outil `polli_quests` + commande `/poll quests`. Affiche vos quêtes par catégorie et le **Pollen gratuit à réclamer** (lecture `/account/quests`). Utiliser simplement le plugin complète plusieurs quêtes rétroactivement.
- **🆓 `gen_edit_image_free`** : Génération ET édition d'images **toujours gratuites, sans clé** (~20/jour), accessibles à n'importe quel modèle OpenCode. Support 1-3 images en entrée (chemin local, URL ou data URI).
- **🆓 `gen_video_free`** : Génération vidéo **gratuite, sans clé** (~5/jour), avec image de première frame et audio optionnels. Flux asynchrone (poll de job).
- **🔐 Device Login** : Nouvelle commande `/poll login` + outil `polli_login` (connexion en 1 clic type `gh auth login`). Ouverture navigateur automatique, poller de fond, mode `wait` pour l'agent, attribution à l'app via `client_id`. Guide de création de clé intégré (Profile+Usage, budget/expiry).
- **🇨🇳 Chinois (zh)** : Ajout complet de la 6ème langue runtime. L'interface est désormais disponible en `en, fr, es, de, it, zh`.

### 🛠 Fixes & Corrections

- **Tiers alignés sur l'API officielle** : Ajout de `router` (🐝 10/h) et `anonymous`, correction de `microbe` (0/h). Correction du crash sur `nextResetAt: null` (tiers sans refill) et des dates invalides.
- **Suppression de la table `TIER_LIMITS` fantôme** (anciennes valeurs journalières 10/20) source de dérive, et alignement de `calculateResetDate` sur le système horaire.
- **Narration des tiers corrigée** : Remplacement de la mécanique obsolète (dev points / publish app, supprimée par Pollinations) par la logique **Quêtes**. Onboarding refait dans les 6 langues.
- **i18n** : Câblage réel des conditions de tiers par langue (affichaient l'anglais en dur), + audit de parité (389 clés alignées sur les 6 langues).

---

## [6.2.7.1] — 2026-04-02

### ✨ Nouvelles Fonctionnalités & Refontes
- **API Explorer V4 (Defense-in-Depth)** : Refonte complète de `beta_discovery.ts` avec 4 niveaux de sécurité anti-facturation. Introduction de `search_schema` (recherche OpenAPI full-text locale), `list_models_registry` (introspection 100% locale silencieuse), `fuzz_parameter` (whitelist + injection de valeurs corrompues/sabotage) et `probe_missing` (retrait strict de payloads pour discovery d'erreurs d'API contrôlées).
- **Merge V1 OpenAPI Haute Fidélité** : Intégration de l'Endpoint `/v1/models` au sein du `fetcher.ts`, injectant et superposant dynamiquement les métadonnées `input_modalities`, `context_length` et support multimodal réel plutôt que des fallbacks statiques hasardeux.

### 🛠 Fixes & Optimisations
- **Sécurisation de l'Hydratation Asynchrone** : Le chargement `ModelRegistry.refresh()` est désormais unitairement bloquant au startup, garantissant que 100% des modèles médias et textes soient provisionnés avant que OpenCode ne monte la Dropdown de modèles ou exécute les agents.
- **Fallback Universel et Résilience** : Sécurisation absolue sur le endpoint gratuit `text.pollinations.ai` pour les chutes sans quota, et rafraîchissement d'isolation sur `cache.ts` pour une meilleure bascule hors ligne.

---

## [6.2.4] — 2026-03-28

### 🔄 Major Change — Hourly Quota System (Pollinations API Update)

**Breaking Change**: Pollinations.ai has migrated from a **daily** to an **hourly** quota reset system. This update adapts the plugin to the new economic model.

#### 📊 New Tier Limits (Hourly Reset)

| Tier | Old (Daily) | **New (Hourly)** | Factor |
|------|-------------|------------------|--------|
| 🦠 Microbe | 0.1/day | **0.01/hour** | ×0.024 |
| 🍄 Spore | 1/day | **0.01/hour** | ×0.024 |
| 🌱 Seed | 3/day | **0.15/hour** | ×0.075 |
| 🌸 Flower | 10/day | **0.40/hour** | ×0.04 |
| 🍯 Nectar | 20/day | **0.80/hour** | ×0.04 |

#### 🛠 Technical Changes

- **`src/server/quota.ts`**: 
  - Replaced `ONE_DAY_MS` constant with `ONE_HOUR_MS` (60 * 60 * 1000)
  - Updated `TIER_LIMITS` to reflect new hourly quotas
  - `calculateResetInfo()` now computes time since last hour reset instead of daily reset
  
- **`src/server/quota.ts` Line 262**: Progress percentage now calculated against 1-hour window instead of 24-hour window

#### 📈 Impact on Users

- **More Frequent Resets**: Quotas now refresh every hour at :00 (visible via `/poll usage`)
- **Better Distribution**: Prevents quota exhaustion spikes; smoother usage throughout the day
- **SafetyNet Adaptation**: The `alwaysfree` mode automatically switches to free tier when >10% of hourly quota is consumed
- **Wallet Usage**: Free tier quota is consumed first; wallet balance used only when quota is insufficient

#### 📝 Documentation Updates

- Updated README.md with new tier table and hourly reset explanations
- Added warnings about hourly reset system
- Clarified distinction between free tier (hourly) and wallet (persistent)

---

## [6.1.0-beta.31] — 2026-02-27

### 🛠 Fix — Affichage des paramètres Agent (polli_config)
- **Toast Configs (UI)** : Correction du formatage de notification pour les modifications agentiques complexes. Les objets imbriqués transmis par l'IA (comme `thresholds`) sont désormais correctement encodés en texte lors de l'affichage dans la barre de statut *(fini le `[object Object]`)*.

---

## [6.1.0-beta.30] — 2026-02-27

### 🛠 Architecture & Agent — Alignement final des concepts et Nettoyage
- **Suppression du Mock (pollimock)** : Le modèle virtuel `Command Handler (Virtual)` et le hook exclusif sur `pollimock-handler` (dans `index.ts` et `proxy.ts`) ont été définitivement supprimés car obsolètes. L'Agent d'aide utilise exclusivement le handler `pollinations/connect` (🌸 Pollinations — Guide & Connexion).
- **Recadrage Sémantique de `polli_config`** : Suite aux erreurs de compréhension persistantes chez l'Agent Kimi (assimilation du "mode" à un statut "payant/gratuit" sur les tools ou de `enter.agent` à la génération média), la taxonomie a été une nouvelle fois durcie :
  - `enter.agent` et `free.agent` : Explicitée comme étant *uniquement* dédiés au raisonnement logique, JAMAIS pour générer des images ou des vidéos.
  - `enablePaidTools/costConfirmation` : Repositionnée sur l'impact de coût estimé via le Pollen (`costThreshold`) et non sur une distinction "Outil de base" / "Outil payant". S'active **dès qu'un outil engage du wallet ou du tier** au -delà du `costThreshold`.
- **Mise à jour Documents** : Les documentations publiques (`README.md` et `TECHNICAL_MANUAL.md`) ont été mises à jour pour acter la séparation en 3 piliers (Chat, Tools, UI) des paramètres de configuration.

---

## [6.1.0-beta.29] — 2026-02-27

### 🤖 Agent System — Refonte Sémantique Majeure (Chat vs Tools)
- **Séparation Conceptuelle Stricte** : La description du tool `polli_config` a été entièrement réécrite pour forcer l'IA à scinder sa compréhension en 3 catégories indépendantes :
  1. `CHAT MODELS & FALLBACKS` (gère le `mode` et les seuils d'avertissement `thresholdsTier` / `thresholdsWallet` qui déclenchent les fallbacks du chat).
  2. `TOOLS PROTECTION` (gère indépendamment l'activation `enablePaidTools`, les versements `costConfirmationRequired` et l'affichage `costEstimator` pour les tools de génération).
  3. `UI & NOTIFICATIONS` (gère la `statusBar`).
  *L'Agent ne fera plus jamais l'amalgame entre le Mode du Chat et l'activation des Outils Payants.*
- **Toasts Exhaustifs** : La notification système générée lors d'une modification agentique affiche désormais la clé ET sa nouvelle valeur *(ex: Configuration modifiée par l'Agent (mode=manual, enablePaidTools=false))*.

---

## [6.1.0-beta.28] — 2026-02-27

### 🛠 UI & Commandes — Refonte du tableau `/poll config`
- **Version Dynamique** : Le tableau markdown renvoyé par la commande `/poll config` affiche de nouveau la version exacte du plugin.
- **Homogénéisation des Alias** : Toutes les commandes listées dans `/poll config` et `/poll help` utilisent désormais l'alias court `/poll` par défaut (et mentionnent que `/pollinations` reste valide) pour plus de clarté.
- **Correction Clé Configuration** : L'option `costConfirmation` affichée dans le tableau a été corrigée en `costConfirmationRequired` pour correspondre à la véritable clé de l'API.

---

## [6.1.0-beta.27] — 2026-02-27

### 🤖 Agent System — Affinements de `polli_config`
- **Correction Sémantique du 'Mode'** : Mise à jour de la description de l'argument `mode` pour avertir fermement l'IA que sa modification n'impacte ni les droits d'accès ni l'activation des outils payants. La distinction avec les autres paramètres est dorénavant explicite et empêchera les hallucinations logicelles constatées chez certains LLMs (ex: Kimi).
- **Toasts Détaillés** : Lors de la modification silencieuse d'un paramètre, la notification visuelle (`emitStatusToast`) liste maintenant textuellement le(s) paramètre(s) touché(s) entre parenthèses *(ex: Configuration modifiée par l'Agent (costConfirmationRequired))*.

---

## [6.1.0-beta.26] — 2026-02-27

### 🤖 Agent System — Upgrade `polli_config`
- **Seuils en Pourcentage** : L'outil `polli_config` gère désormais `thresholdsTier` et `thresholdsWallet` explicitement en mode pourcentage (0-100%) rendant l'interface compatible avec le système de protection des portefeuilles.
- **Visual Feedback** : Toute modification de la configuration par l'agent déclenche désormais un toast visuel discret s'affichant dans la barre d'état OpenCode (`emitStatusToast`) pour alerter l'utilisateur d'un changement de règle effectué en arrière plan.

---

## [6.1.0-beta.25] — 2026-02-27

### 🤖 Agent System — Outil de Configuration Autonome (`polli_config`)
- **Nouvel Outil `polli_config`** : Ajout d'un outil exclusif aux agents (disponible si clé API renseignée) leur permettant de lire (`action: view`) ou modifier (`action: update`) la configuration du plugin à la volée.
- **Guidage IA Avancé** : L'outil intègre des descriptions systémiques ultra-pédagogiques pour empêcher l'Agent de faire des contresens (ex: séparer le concept de "Mode Manuel" du paramètre `costEstimator` et `costConfirmationRequired`).
- Gestion en direct via l'Agent des paramètres : `mode`, `costEstimator`, `statusBar`, `costConfirmationRequired`, `enablePaidTools`, `costThreshold`.

---

## [6.1.0-beta.24] — 2026-02-27

### 🔐 Sécurité & Optimisation — Rembg API (Sprint 3)
- **Fast-Lane & Anti-Leech HMAC** : Le tool `remove_background` n'embarque plus la clé API statique. Il génère désormais une signature asymétrique HMAC (`Authorization: Bearer community:sha256`) avec un jeton d'expiration de 60 secondes pour les appels communautaires (leech-blocker). 
- **Compatibilité VIP Absolue** : Détection silencieuse du fichier `~/.config/opencode/cut_vip.json`. Les développeurs disposant de leur propre instance et clé récupèrent l'accès immédiat (Header `X-Api-Key` old-school bypassant la file d'attente HMAC côté serveur).
- **Historique GitHub Nettoyé** : Les anciennes versions (`beta.1` à `beta.22`) stockant accidentellement la clé API en clair ont été purgées et écrasées (git filter-branch force-push). Seule la branch `v6-beta` propre subsiste.

---

## [6.1.0-beta.23] — 2026-02-27

### 🔐 Sécurité & Optimisation — Rembg API (Sprint 3)
- **Fast-Lane & Anti-Leech HMAC** : Le tool `remove_background` n'embarque plus la clé API statique. Il génère désormais une signature asymétrique HMAC (`Authorization: Bearer community:sha256`) avec un jeton d'expiration de 60 secondes pour les appels communautaires (leech-blocker). 
- **Compatibilité VIP Absolue** : Détection silencieuse du fichier `~/.config/opencode/cut_vip.json`. Les développeurs disposant de leur propre instance et clé récupèrent l'accès immédiat (Header `X-Api-Key` old-school bypassant la file d'attente HMAC côté serveur).
- **Historique GitHub Nettoyé** : Les anciennes versions (`beta.1` à `beta.22`) stockant accidentellement la clé API en clair ont été purgées et écrasées (git filter-branch force-push). Seule la branch `v6-beta` propre subsiste.

---

## [6.1.0-beta.22] — 2026-02-26

### ✨ Refonte Majeure — Moteur de Quotas et Timezone (Sprint 2)
- **Suppression du Ledger Local** : Le système de cache lourd et capricieux `usage_history.json` a été entièrement supprimé.
- **Smart Fetch API** : Remplacé par une boucle récursive interrogeant l'API `/account/usage?limit=100&offset=x` jusqu'à isoler mathématiquement la consommation unique de la journée. Les commandes `/poll usage full` utilisent désormais ce système paginé sans limite à 100 requêtes.
- **Correction Timezone Absolue** : Le calcul du reset ne bidouille plus l'heure locale, il prend simplement `nextResetAt - 24h` (UTC) en source de vérité API inébranlable.
- **Calcul Strict Wallet/Freetier** : La consommation payante du Wallet est maintenant déduite de la soustraction pure : `Balance Totale Pollinations - Crédits FreeTiers restants`. Sync garantie à 100% avec le compte réel.

### ✨ Refonte — Pricing Dynamique (Sprint 1.5)
- **Statistiques Tinybird** : Le `fetcher.ts` récupère désormais en parallèle les métriques d'usage des modèles via `/api/model-stats` pour injecter un `averageCost` empirique dans le `ModelRegistry`.
- **Cost Guard (Max x3)** : Les modèles facturés aux tokens (texte, audio) bénéficient d'un garde-fou x3 sur l'estimateur de coût. Les rapports d'outils génératifs intègrent désormais dynamiquement le "Max théorique".

---

## [6.1.0-beta.18] — 2026-02-20

### 🐛 Fixed — UX Cleanups
- Removed experimental TUI prompt injection (`client.tui.appendPrompt`) which caused display issues without returning visible tool feedback in the OpenCode chat.
- Restored text-only guidance for `polli_gen_confirm` tool to ensure the agent asks the user directly for validation.

---

## [6.1.0-beta] — 2026-02-18

This release transforms the plugin from a smart proxy into a full multimodal agent toolkit. OpenCode's agent mode now has native access to Pollinations APIs and media processing tools.

**Pollinations Generation Tools** (`src/tools/pollinations/`)
- Added `gen_image` — generate images from a text prompt (Flux, SDXL, etc.)
- Added `gen_audio` — generate speech and sound effects
- Added `gen_music` — generate music from a description
- Added `gen_video` — generate short video clips
- Added `transcribe_audio` — transcribe a local audio file to text
- Added `deepsearch` — multi-step AI-powered deep research
- Added `search_crawl_scrape` — web search with full-page scraping

**Design Tools** (`src/tools/design/`)
- Added `gen_diagram` — generate flowcharts, sequence diagrams, architecture diagrams
- Added `gen_palette` — create color palettes from a description or image
- Added `gen_qrcode` — generate styled QR codes

**Power Tools** (`src/tools/power/`)
- Added `remove_background` — background removal with free and BackgroundCut HD providers
- Added `rmbg_keys` — manage BackgroundCut API keys (`list`, `add`, `remove`, `clear`) with round-robin rotation
- Added `extract_audio` — extract audio track from a video file
- Added `extract_frames` — extract frames from a video at a configurable interval
- Added `file_to_url` — upload a local file and return a public URL

**Background Removal — Key Rotation Logic**
- On `402` / `429` / `401` from BackgroundCut → automatically rotate to the next stored key
- If all keys exhausted and `provider=auto` → silent fallback to free provider
- If `provider=backgroundcut` explicitly set → throw instead of silent fallback
- Keys stored at `~/.pollinations/backgroundcut_keys.json`

### ✨ Added
- **Ledger quota system** — local `~/.pollinations/usage_history.json` tracks usage instantly. Replaces sole reliance on the 30s-cached API for dashboard display.
- **`src/server/status.ts`** — new module managing the OpenCode status bar via the `session.idle` hook. Shows current mode, tier, and Pollen balance after each response.
- **Stealth notification mode** — status toasts are now suppressed when the active session is not a Pollinations Enterprise (paid) session. Eliminates noise when switching between multiple providers.

### 🔧 Changed
- Tool registry now initialized at plugin startup and passed to OpenCode via `tool:` export key
- Tool count logged at startup: `[Tools] N tools registered`
- Provider name in OpenCode now includes version: `Pollinations AI (v6.1.0-beta)`

---

## [5.9.1] — 2026-01-28

### 🐛 Fixed — Enterprise Schema Sanitization

Critical interoperability fixes for enterprise model backends that enforce strict JSON schema constraints.

- **Azure / OpenAI**: Truncate tool list to 120 entries (hard API limit). Truncate `tool_call` IDs to 40 characters.
- **Vertex / Gemini**: Dereference `$ref` schemas inline. Disable `google_search_retrieval` flag.
- **Kimi / Moonshot**: Set `frequency_penalty: 1.1`, `presence_penalty: 0.4`, and anti-loop stop tokens (`["<|endoftext|>", "User:", "\nUser", "User :"]`)
- **Nova**: Cap output to 8000 tokens
- **Stop reason normalization**: Normalize all non-standard `finish_reason` values (`STOP`, `did_not_finish`, `finished`, `end_turn`, `MAX_TOKENS`) to either `stop` or `tool_calls` depending on context

### ✨ Added
- **Loop detection (Guillotine)**: If the response stream contains a line matching `\n\s*(User|user)\s*:`, the stream is immediately hard-stopped to prevent infinite agent loops

---

## [5.6.0] — 2025-12-10

### ✨ Added — Limited Key Support
- Detect API keys that allow generation but block `/account/usage` and `/account/profile` (returns 403/401)
- `keyHasAccessToProfile: false` stored in config when profile endpoints are inaccessible
- Mode is force-switched to `manual` for limited keys to skip quota verification
- Generation allowed: proxy intercepts quota 403s, emits a warning toast, and lets the request through
- Dashboard displays "Limited Key (Generation Only)" alert instead of crashing

### 🔧 Changed
- `/connect` command now performs a strict endpoint permission check before saving key
- Dashboard gracefully degrades when quota endpoints are unavailable

---

## [5.5.0] — 2025-11-20

### ✨ Added — Paid-Only Model Enforcement
- Models tagged `paid_only: true` (e.g. `gemini-large`, `veo`, `seedream-pro`) now require `walletBalance > 0`
- Daily Pollen grant (tier credits) cannot be used for paid-only models
- Proxy checks `paid_only` flag before routing — immediate fallback to free model if wallet is empty

### 🔧 Changed
- `QuotaStatus` interface extended with `isUsingWallet` and `canUseEnterprise` fields
- Quota cache TTL kept at 30 seconds; Ledger introduced in v6.1 for supplemental tracking

---

## [5.4.14] — 2025-11-05

### 🔧 Changed — Temporal Authority for API Key
- Config reader now compares `mtime` of `config.json` and `auth.json`
- The most recently modified file wins for API key resolution
- `opencode.json` remains a last-resort fallback only
- Eliminates key conflicts when both files exist

---

## [5.4.6] — 2025-10-15

### 🚀 Major — Cross-Platform Support + Dynamic Ports

- **Dynamic port allocation**: Proxy now calls `server.listen(0, '127.0.0.1')` and uses the OS-assigned port. No more hardcoded port 10001.
- **Removed `fuser -k`**: Linux-only zombie-killing logic removed entirely. Plugin is now truly cross-platform (Windows, macOS, Linux).
- **Removed `POLLINATIONS_PORT` env variable**: No longer needed; port communicated internally.
- **Gemini tools auto-fallback**: When Gemini returns a 401 on a tool-enabled request, automatically retries with OpenAI instead of failing

---

## [5.0.0] — 2025-09-01

### 🚀 Major — Safety Net System + Mode Architecture

- **Three routing modes**: `manual`, `alwaysfree`, `pro`
  - `manual`: user picks model, no automatic switching
  - `alwaysfree`: strictly free models, blocks paid routing
  - `pro`: enterprise models with automatic free fallback when quota is low
- **Transparent fallback**: on upstream `402`/`429`/`401`/`403` → switch to `fallbacks.free.main`, emit warning toast, inject warning message into stream, retry
- **Quota tracking**: reads `/account/profile`, `/account/balance`, `/account/usage` from `gen.pollinations.ai`
- **Tier system**: Spore (1), Seed (3), Flower (10), Nectar (20) Pollen/day
- **`/pollinations` CLI commands**: `usage`, `mode`, `fallback`, `config`, `help`
- **Configurable thresholds**: `threshold_tier` (%) and `threshold_wallet` ($) trigger Safety Net

### ✨ Added
- `src/server/quota.ts` — `QuotaStatus` interface and 30s-cached quota fetch
- `src/server/commands.ts` — command router + OpenCode `tui.command.execute` hook
- `src/server/toast.ts` — dual notification channels (`status`, `log`) with `none`/`alert`/`all` verbosity
- `src/server/config.ts` — `PollinationsConfigV5` schema, `loadConfig()`, `saveConfig()`
- `~/.pollinations/config.json` — persistent configuration file
- Config file watcher placeholder (not yet implemented — scheduled v6.2)

---

## [4.0.0] — 2025-07-10

### 🚀 Major — Modular Architecture + Enterprise Support

- Full rewrite into modular TypeScript structure (`src/server/`)
- Enterprise Universe support: `gen.pollinations.ai` with Bearer token auth
- Model prefix system: `free/` routes to Free Universe, `enter/` routes to Enterprise
- Toast notification system introduced
- `src/server/generate-config.ts` — dynamic model discovery from API at startup
- Model enrichment: auto-add `high_reasoning` variant for reasoning models, `safe_tokens` for Claude/Mistral/Llama

---

## [3.0.0] — 2025-05-01

### 🔧 Changed
- Architecture refactor: proxy logic extracted into separate module
- Improved error handling for upstream timeouts and malformed responses
- Basic streaming SSE support

---

## [2.0.0] — 2025-03-15

### ✨ Added
- OpenCode plugin API integration (`@opencode-ai/plugin`)
- `config()` hook for dynamic provider + model injection
- Support for `gemini-search` and `mistral` free models

---

## [1.0.0] — 2025-02-01

### 🎉 Initial Release
- Basic HTTP proxy to `text.pollinations.ai`
- Free Universe models: `openai`, `gemini`, `mistral`
- Static port 10001
- No authentication, no quota tracking
- Published to OpenCode ecosystem → earned **Flower tier** (10 Pollen/day)

---

## Planned

### [6.2.0] — Q2 2026
- `/pollinations models` and `/pollinations pricing` commands (spec complete — see `FEATURE_PRICING_MODELS_COMMANDS.md`)
- Config file watcher (hot-reload without restart)
- Signature map LRU eviction (cap at 1000 entries)
- Unit tests for `proxy.ts`, `quota.ts`, and `tools/`
- Structured logging (JSON format, log rotation at 10MB)
- `/poll status` one-liner command

### [7.0.0] — Q4 2026
- Smart Router: cost-aware and latency-aware model selection
- Multi-provider failover (OpenRouter fallback)

### [8.0.0] — 2027
- Web Dashboard
- Team features (shared quotas, API keys)
- Persistent memory (vector DB)

---

*Maintained by [@fkom13](https://github.com/fkom13) & the Pollinations community.*
