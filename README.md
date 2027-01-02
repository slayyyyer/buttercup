# Buttercup

A little painter who lives on your desktop and watches your coding agent: Claude
Code, Gemini CLI, Cursor, Codex, Freebuff, or anything else that can run a shell
command. She paints while it works, taps on the glass when it needs you, and can
carry a prompt into Claude without sending it for you.

<p align="center">
  <img src="docs/shots/card.png" width="760" alt="Buttercup on a green hill, holding up her brush beside her own name, painted across the sky in pink pixel letters">
</p>

<p align="center">
  <a href="https://slayyyyer.github.io/buttercup/"><strong>Website</strong></a> ·
  <a href="https://github.com/slayyyyer/buttercup/releases/latest">Windows installer</a> ·
  <a href="https://github.com/slayyyyer/buttercup#readme">Source</a>
</p>

```
Claude Code ──hooks──────────┐
Gemini CLI ──hooks───────────┤
Cursor ──hooks───────────────┤
Codex ──hooks────────────────┤
Freebuff ──AGENTS.md─────────┤
repo edits ──watcher─────────┼──► HTTP + SSE 127.0.0.1:4517 ──► daemon ──► ~/.buttercup/state.json
a script ──buttercup─────────┘                                    │
                                                                  └──► Electron overlay + settings
```

Buttercup is not a chatbot. Agents send events; the daemon owns the state and
the overlay draws it. Claude, Gemini CLI, Cursor, and Codex hooks are explicit. The
Freebuff watcher is inferred and labeled as such.

## Status

The latest release is **v6.6.0**. The 2.0 line rebuilt the companion around an
asset-driven character system and a request-aware session model; 2.1 added a
real size control and kept compact mode inside its window; 2.2 added reactions,
project jumps, sound choices, and per-display corners; 3.3 reads two more local
sources and stops a silent session from looking like live work. Up to 4.0 there
were twenty-two companions to choose from. Since then there is one, a little
painter:

- [x] felt artwork in layers, drawn by one engine for the overlay, the settings
  preview, and the website
- [x] sixty-four outfits, each with its own hair, and seven themes that color her
  pill, panels, and buttons
- [x] poses: idle, thinking, typing left/right, happy, wave, sleepy, reading, tea, gardening
- [x] reactions: flustered, tapping, squish, waiting, and an explicit-only celebrate
- [x] full composer for Claude with draft-safe `claude://` handoff
- [x] request-aware concurrent sessions with pending badges that only count requests
- [x] three lifecycles: 30s completion presentation, 5m recent completions, 30m stale sessions
- [x] six-section settings window with live preview, wardrobe, alerts, connection, updates
- [x] favorites, Surprise me, and room for 32 saved looks
- [x] opt-in daily rotation that starts the next local day and skips looks she no longer has
- [x] default-off request/completion notifications, sounds, and 15m/1h/4h snooze
- [x] packaged Claude hook installer with a stable launcher and health distinctions
- [x] Codex lifecycle hooks with a stable launcher, connection health, and view-only permission signals
- [x] draft-aware update guard and explicit deferred-update resume
- [x] Freebuff's own session database read read-only, so a running turn is explicit
- [x] a zero-config Claude transcript fallback that yields to installed hooks
- [x] a 90-second liveness clock that marks a silent session quiet without deleting it
- [x] pose hysteresis so a tool boundary cannot strobe the art
- [x] readiness reported per adapter in `/health`, `/state`, and `buttercup status`

Every release from 2.0.1 through 6.6.0 is written up in
[CHANGELOG.md](CHANGELOG.md).

## Requirements

- Node.js 20+ to run from source or use the CLI
- Windows, macOS or Linux with a desktop session (the overlay is Electron)
- Git is recommended for the Freebuff watcher

## Install and run

Buttercup ships unsigned, so Windows and macOS both warn once. On macOS the
terminal is the better path: one command, and Homebrew keeps upgrades in the
same place. On Windows the release installer is the install path, because
Buttercup is not in a package manager there.

### macOS: Homebrew tap

```bash
brew tap slayyyyer/buttercup https://github.com/slayyyyer/buttercup
brew trust slayyyyer/buttercup
brew install --cask buttercup
```

Homebrew refuses to load casks from an untrusted third-party tap, so
`brew trust` is required between the tap and the install. It approves this one
tap, not every tap, and the install fails without it.

`homebrew/cask` requires Gatekeeper to pass, which an unsigned build cannot, so
Buttercup keeps her own tap (`Casks/buttercup.rb` in this repository). Homebrew
still quarantines the download, so approve her once in **System Settings →
Privacy & Security → Open Anyway**.

macOS lets only signed apps update themselves, so on a Mac Buttercup tells you
when a new version is out, and you install it: quit her, run
`brew upgrade --cask buttercup` (or take the new disk image, if you installed
her from one), and open her again. Homebrew looks for new versions only once a
day. If it says that you already have the latest one, run `brew update` first.

### Direct installers

Buttercup **6.6.0** ships for Windows, macOS, and Linux:

- **Windows 10/11 (x64):** [installer](https://github.com/slayyyyer/buttercup/releases/download/v6.6.0/Buttercup-6.6.0-win-x64.exe) · [SHA-256](https://github.com/slayyyyer/buttercup/releases/download/v6.6.0/Buttercup-6.6.0-win-x64.exe.sha256)
- **macOS Apple silicon:** [dmg](https://github.com/slayyyyer/buttercup/releases/download/v6.6.0/Buttercup-6.6.0-mac-arm64.dmg) · [SHA-256](https://github.com/slayyyyer/buttercup/releases/download/v6.6.0/Buttercup-6.6.0-mac-arm64.dmg.sha256)
- **macOS Intel:** [dmg](https://github.com/slayyyyer/buttercup/releases/download/v6.6.0/Buttercup-6.6.0-mac-x64.dmg) · [SHA-256](https://github.com/slayyyyer/buttercup/releases/download/v6.6.0/Buttercup-6.6.0-mac-x64.dmg.sha256)
- **Linux x64:** [AppImage](https://github.com/slayyyyer/buttercup/releases/download/v6.6.0/Buttercup-6.6.0-linux-x86_64.AppImage) · [SHA-256](https://github.com/slayyyyer/buttercup/releases/download/v6.6.0/Buttercup-6.6.0-linux-x86_64.AppImage.sha256)

The packaged app includes Buttercup, the local daemon, and stable hook and CLI
launchers, so Claude Code does **not** need a Node checkout. Open **Settings →
Connection** to install or repair the hooks and the `/buttercup` command. Only
the optional `buttercup` terminal CLI runs from the source checkout.

Builds are unsigned unless signing credentials are configured, so Windows
SmartScreen and macOS Gatekeeper may ask you to confirm. See
[Release signing](#release-signing).

### From source

```bash
npm install          # installs Electron
npm link             # optional: put `buttercup` on your PATH
buttercup overlay    # starts the daemon on demand and shows Buttercup
```

The overlay is frameless and transparent, and it floats over your other windows
unless you [switch that off](#floating-over-your-windows). Drag her wherever you
like, click her to say hi, right-click for the menu, and use the toolbar at her
feet for compose, activity, saying hi, compact mode, and settings.

The first-run setup window explains the overlay, the global shortcut, the
Claude connection, and where state lives. Reopen it from the tray or with
`buttercup overlay --onboarding`.

<p align="center">
  <img src="docs/shots/overlay.webp" width="320" alt="Buttercup at her easel in the cherry dress. A bubble over her head says Claude is using Edit, her pill says Working, editing, and a small toolbar sits at her feet">
</p>

### Coming from 5.0 or earlier

Up to 5.0 the app, the command, and her folder were called `buffy`, the name she
started out with. An installed copy sorts that out by itself. At its first start
it brings along everything in `~/.buffy`, connects your agents again, and on
Windows and Linux keeps **Launch at login**. A week later it deletes what the old
copy left behind. A few things are up to you:

- **On a Mac,** turn on **Launch at login** again. If you installed her from a
  disk image, also quit the old `Buffy.app` and delete it. Homebrew does that
  for you.
- **On Windows,** pin her to the taskbar again if you had her there.
- **In a project** with her instructions or hooks, run
  `buttercup install freebuff` or `buttercup install claude` there again. That
  replaces the old ones.
- **From source,** run `npm unlink -g buffy` and `npm link`, and connect your
  agents again.
- **In your own scripts,** `buffy` is now `buttercup`, and variables start with
  `BUTTERCUP_` instead of `BUFFY_`.

## Compose for Claude

Buttercup's composer is a draft tray, not a send button with a text field.

- The default global shortcut is **Ctrl/Cmd + Shift + B**. Change it in
  **Settings → Shortcuts**. If the accelerator is already taken, Buttercup
  reports the conflict and keeps the previous shortcut; it never silently falls
  back.
- Summoning reveals the overlay, expands the composer, places it near the
  pointer when hidden, and focuses the existing draft without recording or
  sending anything.
- **Ctrl/Cmd + Enter** hands the draft to Claude. Buttercup opens
  `claude://code/new?q=<encoded>` through the OS.
- Unicode, newlines, and literal `+` survive encoding.
- The handoff is deliberately capped at **4,000 encoded URL characters**. A
  longer draft is rejected with a copy fallback; it is never truncated.
- Buttercup logs no prompt-bearing URL. A successful OS launch only proves the
  link was handed to the operating system; Claude still shows the prompt for
  review.
- Drafts live in the main process, not on disk. Hiding, compact mode, settings,
  failed opens, and window resizes preserve the draft. It clears only after a
  successful handoff if the revision has not changed in the meantime.
- **Escape** closes the panel and asks the OS to restore focus where supported.
- Update prompts never interrupt an open composer, a non-empty draft, or an
  in-flight handoff.

<p align="center">
  <img src="docs/shots/compose.webp" width="360" alt="Buttercup looks over the top of her composer, which has a prompt typed into it and the buttons Copy and Open in Claude">
</p>

## Wardrobe and poses

Buttercup is drawn in layers: her hair, her outfit, her face, and whatever she
has in her hands. The overlay, the settings preview, and the pictures on the
website all come out of the same renderer. What she is doing is what your agent
is doing:

| When | What she does | Pose |
| --- | --- | --- |
| Nothing is going on | holds her brush and palette, with a small doodle in the air | `idle` |
| It thinks | puts a finger to her chin | `thinking` |
| It reads or searches | opens her sketchbook | `reading` |
| It edits, runs something, or does any other work | paints at her easel | `typingLeft` · `typingRight` |
| It has worked for a minute without a break | crosses her arms next to a little clock | `waiting` |
| Its context is compacting | squeezes the last drop out of a tube of paint | `squish` |
| It needs you | taps on the glass | `tapping` |
| A tool reports an error | puts her hands to her cheeks under a small rain cloud | `flustered` |
| It finishes, or you say hi | holds up the finished painting | `happy` |
| A test or a build passes | throws up her arms in a shower of confetti | `celebrate` |
| She comes back after being hidden | waves | `wave` |
| It stays quiet | drinks tea, sketches, waters a flower, or stretches | `tea` · `reading` · `gardening` |
| Two minutes go by without work | naps with a heart-shaped pillow | `sleepy` |

A celebration is never inferred from file churn. Send it explicitly after a
pass you actually saw:

```sh
buttercup celebrate "tests passed"
```

The Claude Code hook also forwards a celebration when a test or build command's
`tool_response` carries an explicit zero exit code. Without that code, the hook
stays quiet rather than guessing.

Open **Settings → Companion & wardrobe** to:

- change her name and pronouns
- pick one of her sixty-four outfits, and preview her in every pose:
  - **Studio day**: a tie-dye sweater, ripped jeans, and two brushes in her bun
  - **Cherry dress**: a cherry print, a pink cardigan, and her hair down
  - **Midnight rose**: a little black dress, lace gloves, red boots, and a rose
    in her hair
  - **Snow day**: a sweater with hearts and snowflakes, a tartan skirt, and a
    side braid
  - **Garden day**: green overalls, a gingham shirt, and daisies around her bun
  - **Roller rink**: a rainbow tee, flared jeans, roller skates, and a high
    ponytail
  - **Starry night**: a swirly night sky on her skirt, gold boots, and two buns
    with stars
  - **Fairy tale**: butterfly wings, a petal skirt, ribbon slippers, and flowers
    down her braid
  - **Mermaid**: a shell top, a shimmery scale skirt with a fin, and sea green in
    her hair
  - **Pajama party**: satin pajamas with moons and stars, bunny slippers, and a
    scrunchie
  - **Rock show**: a leather jacket, pink tulle, fishnets, and two braids with
    pink streaks
  - **Love letter**: a heart-print dress, rose cardigan, and a tiny bow in her bun
  - **Puddle jumper**: a sky-blue raincoat, sunny toggles, striped lining, and rain boots
  - **Tea garden**: a rose gingham pinafore, scalloped apron, and daisies in her braid
  - **Bluebell check**: blue gingham, a sailor collar, ballet slippers, and a flower in her braid
  - **Lemon drop**: a sunny dotted dress with scalloped hems, sneakers, and a pink bow
  - **Lavender moon**: a starry lilac top and deep-purple skirt with gold boots
  - **Peach ruffle**: a daisy-print peach dress, ruffled collar, and rose hair clip
  - **Mint twirl**: a mint sailor blouse, confetti skirt, and comfy trainers
  - **Rosewater**: a rose-pink wrap dress with tiny hearts, a sash, and a matching rose
  - **Daisy sunshine**: a mint blouse and golden daisy skirt with cheerful yellow boots
  - **Cocoa bow**: a cocoa heart-print skirt, soft ruffled collar, and gold belt
  - **Cloudberry**: fluffy cloud prints, a lavender bubble skirt, and pearl ponytail ties
  - **Star sprinkle**: a rose-pink top, midnight star skirt, gold boots, and starry tights
  - **Strawberry picnic**: a strawberry skirt, little cream apron, and a bow in her braid
  - **Ribbon parade**: a blue tiered skirt, tiny bows, and a rosy ruffle collar
  - **Poppy patch**: a red poppy skirt, soft green blouse, and rain boots
  - **Pearl ball**: a lilac tiered party dress, pearl hair ties, and golden boots
  - **Swan lake**: a swan-print petal skirt, sailor collar, and ballet slippers
  - **Sugarplum tutu**: a purple double-tier tutu with tiny stars and satin shoes
  - **Apricot bloom**: a warm apricot tulip dress with a scalloped hem
  - **Berry cobbler**: a blueberry skirt with cherry prints and comfy trainers
  - **Cupcake cotton**: a candy-pink diamond skirt, lilac sailor top, and twin braids
  - **Garden party**: a patchwork green skirt, petal apron, and yellow boots
  - **Static star**: a hot-pink top, midnight pleats, star tights, and gold boots
  - **Electric heart**: a black heart skirt, neon sleeves, and silver safety-pin clips
  - **Checkered chaos**: a pink checkerboard skirt, violet sailor top, and star tights
  - **Midnight melody**: dark stripes, violet layers, braided pins, and gold boots
  - **Neon vamp**: a bat-print red skirt, dark cuffs, pink studs, and a bat clip
  - **Scene sweetheart**: a pink plaid skirt, teal belt, and an oversized hair bow
  - **Punk picnic**: a safety-pin wrap skirt, green top, and studded pockets
  - **Moon bunny**: a crescent-print skirt, bubble hem, and fluffy slippers
  - **Glitter grunge**: a tiny skull skirt, green studs, patches, and star tights
  - **Velvet rose**: a dark rose dress with lace trim and a matching flower clip
- pick a theme, the color of her pill, panels, and buttons: Plum, Rose,
  Lavender, Mint, Sky, Butter, or Midnight
- choose one of five sizes, from 80% to 175%
- choose whether she [floats over your other windows](#floating-over-your-windows)
- wear built-in looks or save your own, an outfit and a theme together (up to
  **32**)
- favorite looks, rename/replace/delete saved looks, and choose which saved
  looks participate in rotation
- use **Surprise me**, with a gentle bias toward favorites

A look you saved in 4.0 or earlier names an outfit she no longer has. It stays
in the list, marked **from her old wardrobe**, until you delete it.

<p align="center">
  <img src="docs/shots/settings.webp" width="760" alt="Her wardrobe in the settings window, with outfit choices, seven colors, and a live preview of her with butterfly wings">
</p>

### Daily rotation

Rotation is opt-in and starts on the **next local day**, not the day you enable
it. It only runs while she is resting. An open composer, activity cards, an open
settings window, a handoff, or a drag defers the change. A manual look change on
a local day prevents a reroll that day, and a restart does not reroll a day that
already rotated. Looks she no longer has are skipped without consuming the day
or deleting the look.

## Sessions and lifecycles

Every agent event belongs to a session. Claude hooks use the payload
`session_id`; the watcher has its own session; CLI callers can pass
`--session <id>` or set `BUTTERCUP_SESSION`.

The visible state is the highest-priority active session:

`needs-you` > `error` > `working` > `thinking` > `done` > `idle`

Requests are tracked separately from session state:

- A permission request or question has a stable request id, or a stable
  fingerprint when the hook has no id.
- Unrelated parallel tool completions cannot clear a request.
- A matching request id, tool-use id, or safe fingerprint/tool-name match
  resolves it. Session end clears only that session's requests.
- An idle reminder is informational. It never dismisses a request or wipes a
  recent completion.
- The pending badge counts **unresolved requests only**, not "done" animations.

Activity cards carry the project folder a session reported. **Show project**
opens that folder in your file manager; if the session never reported one, or
the folder is gone, Buttercup copies the session id instead so it can still be
traced with `buttercup status`. Claude hooks supply the folder automatically,
and `buttercup event --cwd <dir>` does it for CLI callers.

Three lifecycles are intentionally separate:

| Lifecycle | Default | What it means |
| --- | --- | --- |
| Completion presentation | 30 seconds | `done` hop/sparkles before Buttercup returns to idle |
| Recent completions | 5 minutes | Activity cards can still show what finished |
| Stale session expiry | 30 minutes | Quiet sessions are removed |

These are configurable with `doneHoldMs` and `sessionTtlMs` in
`~/.buttercup/config.json`.

## Personality and quiet time

**Settings → Personality** controls idle hobbies, extra gestures, return
greetings, sleepiness, thought bubbles (Off / Emoji / Words), reduced motion,
and reply reactions. Reply reactions are **off by default** and only use
transient presentation categories. Decorations pause while composing, recording,
or showing activity cards. Settings previews are visual only and do not trigger
live reactions.

## Floating over your windows

She floats over your other windows, so that you always see her. If you would
rather have your windows cover her, switch off **Float over other windows** in
**Settings → Companion & wardrobe** or in her menu. That works at once, at full
size and in compact mode, and she remembers it.

Switched off, she still comes to the front when an agent needs you, and steps
back when you have answered. The window you are in keeps the keyboard, and a
snooze holds her back. You can also get her yourself:

- click her tray icon; where that opens its menu, as on a Mac, choose **Bring
  Buttercup to the front**
- press the summon shortcut, which opens the composer
- start her again

On Windows she also floats over a window that fills the screen. On a Mac she stays
out of other apps' full-screen spaces. On Linux it takes an X11 session: under
Wayland only the desktop itself can keep a window in front, so there the switch is
locked. Your desktop's own window menu can do it instead, with Alt+Space in GNOME
or Alt+F3 in KDE.

## Alerts

Request and completion notifications are **off by default**, as are sounds.
Enable them in **Settings → Alerts**; sound alerts can be a soft two-note chime
with a volume slider or the system beep, and **Test sound** previews the choice.
The first snapshot after startup seeds the dedupe set, so old requests never
burst out on launch. A snooze (15 minutes, 1 hour, or 4 hours) suppresses
delivery but still marks events seen; they are never replayed later. Idle
reminders do not create request alerts, and inferred completion events never
create completion notifications.

With or without notifications, she shows herself that an agent needs you. For that
she also comes out from [behind your windows](#floating-over-your-windows).

## Settings

The settings window has six sections:

1. **Companion & wardrobe** — identity, outfit, theme, size, floating, saved looks, rotation
2. **Personality** — hobbies, gestures, sleep, bubbles, motion, reactions
3. **Shortcuts** — global summon shortcut and conflict status
4. **Alerts** — request/completion/sound switches and snooze
5. **Connection** — Claude, Gemini CLI, Cursor, and Codex hook health with a **Send a test event** button per agent, Claude permission decisions, Freebuff watcher, daemon status
6. **Updates** — current version, update check, install guard (on a Mac: how to get a new version)

The right-hand preview draws her at full size with selectable poses, so wardrobe
changes are visible before you leave settings.

## Claude Code

Use **Settings → Connection → Connect Claude Code** in the packaged app. It
writes a stable launcher to `~/.buttercup/bin/buttercup-hook.cmd` (Windows) or
`~/.buttercup/bin/buttercup-hook` (macOS/Linux), then merges hooks into the
**user** Claude settings (`~/.claude/settings.json`). The launcher runs the
packaged Electron binary in Node mode and survives app updates. It also writes
`~/.buttercup/bin/buttercup-cli.cmd` / `buttercup-cli` for the `/buttercup`
command, so the slash command works without a checkout too.

On Linux she writes her launchers again at every start, because an AppImage is
mounted in a new place each time, and only while it is open. While she is
closed there, a hook exits 0 at once and the event is not recorded.

From a source checkout, the equivalent is:

```bash
buttercup install claude --global
# or project scope:
buttercup install claude
```

The installer:

- preserves unrelated hooks and settings
- backs up every changed file as `<name>.buttercup-backup-<timestamp>`
- writes atomically and restores the prior settings if the command file fails
- respects Claude's `disableAllHooks` and refuses to claim a connection when
  hooks are disabled
- records the install in `~/.buttercup/installs.json`
- observes without blocking by default: every hook exits 0 and writes
  diagnostics only to stderr. The opt-in decision path waits for at most eight
  seconds, then falls through to Claude's normal prompt.

The installed hook vocabulary:

| Claude Code event | Buttercup behavior |
| --- | --- |
| `SessionStart` | session visibility |
| `UserPromptSubmit` | thinking |
| `PreToolUse` | working, with a tool category |
| `PermissionRequest` | explicit permission request; optional Allow/Deny from Buttercup while the hook is live |
| `PostToolUse` | working; resolves matching requests |
| `PostToolUseFailure` | error |
| `Notification` | question/permission request, or informational idle reminder |
| `PreCompact` / `PostCompact` | compacting |
| `SubagentStop` | delegating finished |
| `Stop` | explicit completion |
| `SessionEnd` | session ended; clears its requests |

The settings page distinguishes **not connected**, **installed but no event
seen**, **repair needed**, **hooks disabled**, **connected** (a hook event was
seen within 30 minutes), and **error**. Installation alone is not reported as a
verified connection.

### Permission decisions from Buttercup

**Off by default.** Enable **Settings → Connection → Permission decisions from
Buttercup**. While Claude's `PermissionRequest` hook is waiting, the activity
card shows **Allow once** and **Deny** for that one request. Buttercup holds
Claude's own prompt for up to eight seconds; if nobody answers, the hook exits
without a decision and Claude's normal prompt appears. If the overlay is not
connected, Buttercup does not wait at all.

The response is limited to Claude Code. Gemini, Cursor, and Codex stay
view-only; Codex keeps its own approval prompt. The
daemon requires a local control token for decisions, rejects browser `Origin`
requests, and removes the action as soon as the hook times out or the request is
resolved. The token is written to `~/.buttercup/runtime.json`; it is not an
OS-level boundary against other software running as your user, so enable this
only on a machine you trust.

## Gemini CLI

Use **Settings → Connection → Connect Gemini CLI**. The packaged app writes a
stable launcher to `~/.buttercup/bin/` and merges hook groups into the
**user-level** Gemini settings (`~/.gemini/settings.json`). Existing settings
and hook groups are preserved, unrelated hooks keep running, and
`hooksConfig.enabled: false` is respected rather than overridden. From a source
checkout, use `buttercup install gemini --global`; without `--global` it writes
project settings in `.gemini/settings.json`.

| Gemini CLI event | Buttercup behavior |
| --- | --- |
| `SessionStart` | session visibility |
| `BeforeAgent` | thinking |
| `BeforeTool` | working, with the Gemini tool category |
| `AfterTool` | working; errors become the error state, and a matching tool resolves a permission request |
| `AfterAgent` | explicit completion |
| `Notification` | `ToolPermission` becomes an explicit request; other notices stay quiet |
| `PreCompress` | compacting |
| `SessionEnd` | session ended; clears its requests |

Gemini treats stdout as strict JSON. Every Buttercup Gemini hook exits 0 and
writes `{}`; diagnostics go only to stderr. A permission notification can tell
you that Gemini is waiting, but it cannot grant the permission for you — approve
it in Gemini itself.

## Cursor

Use **Settings → Connection → Connect Cursor**. The packaged app merges hooks
into the **user-level** `~/.cursor/hooks.json`; from a checkout use
`buttercup install cursor --global`, or omit `--global` for a project-level
`.cursor/hooks.json`. Existing hooks and the schema version are preserved.

| Cursor event | Buttercup behavior |
| --- | --- |
| `sessionStart` / `sessionEnd` | session visibility and request cleanup |
| `beforeSubmitPrompt` | thinking |
| `postToolUse` | working, with the tool category |
| `postToolUseFailure` | explicit error |
| `afterFileEdit` | editing |
| `afterShellExecution` | running |
| `preCompact` | compacting |
| `subagentStop` | delegating finished, or error |
| `stop` | completion (or an error state when Cursor reports one) |

Buttercup deliberately **does not install Cursor's `preToolUse` permission
hook**. That hook can approve or deny tool calls, and a status companion must
not make those decisions. Cursor's `beforeSubmitPrompt` receives
`{"continue":true}` and the other hooks receive `{}`, so they observe without
changing the action. Cursor reloads `hooks.json` when it changes; restart Cursor
if it was already open and does not pick up the hooks.

## Codex

Use **Settings → Connection → Connect Codex**. The packaged app merges hooks into
the **user-level** `~/.codex/hooks.json` (or `$CODEX_HOME/hooks.json` when
`CODEX_HOME` is set). From a checkout, use `buttercup install codex --global`;
without `--global` it writes project hooks to `.codex/hooks.json`. Existing
Codex hook groups are preserved and Buttercup's own entries can be removed with
`buttercup uninstall codex [--global]`.

Codex requires you to review and trust new or changed hook definitions with
`/hooks` before they run. Buttercup's in-turn hooks run asynchronously so they
do not delay the turn; Codex runs `SessionEnd` synchronously. Its
`PermissionRequest` signal can show that Codex is waiting, while Codex keeps
its normal approval prompt; Buttercup does not allow or deny the request.

| Codex event | Buttercup behavior |
| --- | --- |
| `SessionStart` | session visibility |
| `UserPromptSubmit` | thinking |
| `PreToolUse` / `PostToolUse` | working, with the tool category; reported tool failures become errors |
| `PermissionRequest` | needs you; approval stays in Codex |
| `PreCompact` / `PostCompact` | compacting |
| `SubagentStart` / `SubagentStop` | delegating |
| `Stop` / `Interrupt` | completion or interrupted turn |
| `SessionEnd` | session ended; clears its requests |

If the same Codex configuration level has both `hooks.json` and inline
`[hooks]` entries in `config.toml`, Codex merges them and may show a startup
warning. Buttercup writes only `hooks.json` and reports when a `config.toml`
exists at that level.

## Freebuff

Freebuff has no user-installable lifecycle hook stream. Buttercup uses two
signals:

- **Repo watcher (dependable):** file churn sends `working`; a quiet window
  sends `done` with category `settled-inferred` and message `activity settled`.
  It never claims a test passed or that work succeeded.
- **AGENTS.md instructions (best-effort):** `buttercup install freebuff` appends
  a marked block asking the agent to send thinking/working/needs-you/done
  events. Agents can ignore it.

The database signal reports a locally executed turn in detail. Freebuff writes
no local turn state for a turn that runs somewhere else, so Buttercup stays
silent about one rather than guessing: no invented tool, file, or completion. A
thread that belongs to a Cloud account but runs here is read in full like any
other.

The watcher is local (`fs.watch` + a periodic `git status`) and does not read
file contents or upload anything. **Settings → Connection** can disable it; the
daemon restarts to apply the change.

## CLI

| Command | Purpose |
| --- | --- |
| `buttercup daemon` | Run the local daemon in the foreground |
| `buttercup event <state> [--msg "text"] [--source name] [--session id] [--cwd dir]` | Send a state change |
| `buttercup hello` | Say hi, mood, and XP |
| `buttercup celebrate [message]` | Explicit celebration for a verified test or build pass |
| `buttercup dismiss <session>` | Clear one active session |
| `buttercup status [--json]` | Current state, sessions, mood, XP, daemon health |
| `buttercup overlay [--dev] [--onboarding] [--shot file.png]` | Show the overlay and optional setup |
| `buttercup hatch "<prompt>"` | Generate a custom sprite with OpenAI Images |
| `buttercup install claude [--global]` | Merge Claude hooks and `/buttercup` |
| `buttercup install gemini [--global]` | Merge Gemini CLI lifecycle hooks |
| `buttercup install cursor [--global]` | Merge Cursor observational hooks |
| `buttercup install codex [--global]` | Merge Codex lifecycle hooks |
| `buttercup uninstall claude [--global]` | Remove only Buttercup's Claude hooks |
| `buttercup uninstall gemini [--global]` | Remove only Buttercup's Gemini hooks |
| `buttercup uninstall cursor [--global]` | Remove only Buttercup's Cursor hooks |
| `buttercup uninstall codex [--global]` | Remove only Buttercup's Codex hooks |
| `buttercup install freebuff` | Add best-effort AGENTS.md instructions |
| `buttercup uninstall freebuff` | Remove only those instructions |

States accepted by `buttercup event`: `idle`, `thinking`, `working`,
`needs-you`, `done`, `error`.

## Files

| Path | Contents |
| --- | --- |
| `~/.buttercup/preferences.json` | v4 identity, looks, floating, personality, shortcuts, alerts, connection, updates |
| `~/.buttercup/state.json` | companion identity, sprite, mood, XP, counters |
| `~/.buttercup/window.json` | full/compact positions, size (80–175% scale), and the remembered corner per display |
| `~/.buttercup/config.json` | port, timing, watcher, hatch settings |
| `~/.buttercup/runtime.json` | daemon pid/port while running |
| `~/.buttercup/onboarding.json` | first-run acknowledgement |
| `~/.buttercup/installs.json` | installer manifest (scope, files, launcher, backups) |
| `~/.buttercup/hook-last-<agent>.json` | last hook event seen per agent (health only) |
| `~/.buttercup/hook-last.json` | legacy Claude health record (still written for compatibility) |
| `~/.buttercup/bin/` | stable packaged hook launcher |
| `~/.buttercup/sprites/` | generated hatch PNGs |

Preferences from 2.0 on carry over: what you typed and switched stays. From
before that, only the hobby and sleep settings of `config.overlay` are read; an
old `~/.buttercup/wardrobe.json` is left alone, because its clothes are gone.

## Configuration

`~/.buttercup/config.json` is optional; defaults include:

```json
{
  "port": 4517,
  "doneHoldMs": 30000,
  "sessionTtlMs": 1800000,
  "livenessMs": 90000,
  "freebuff": {
    "enabled": true,
    "pollMs": 1000,
    "idlePollMs": 5000,
    "staleMs": 120000,
    "maxProjects": 4,
    "explicitGraceMs": 120000
  },
  "claudeTranscript": {
    "enabled": true,
    "pollMs": 1500,
    "activeMs": 900000,
    "stuckMs": 600000,
    "doneWindowMs": 60000,
    "explicitGraceMs": 120000
  },
  "watch": {
    "enabled": true,
    "directory": null,
    "quietMs": 2500,
    "pollMs": 700
  },
  "hatch": {
    "provider": "openai",
    "model": "gpt-image-1",
    "size": "1024x1024",
    "quality": "medium",
    "baseUrl": "https://api.openai.com/v1"
  }
}
```

`BUTTERCUP_PORT` overrides the port for one process. `BUTTERCUP_HOME` relocates
all state (used by tests). `BUTTERCUP_FREEBUFF_HOME` and `CLAUDE_CONFIG_DIR`
relocate the two databases and transcripts those adapters read. Preferences are
edited through the settings window; the main process normalizes them before
every save.

A source switched off in this file — `watch.enabled`, `freebuff.enabled`, or
`claudeTranscript.enabled` — stays off: **Settings → Connection** shows that
switch locked and says why, and the app will not turn it back on. Otherwise the
Settings toggle decides, and `enabled: true` (or no `enabled` line at all) is
only a default. That order is deliberate: a hand-edited file is a statement the
app must not silently undo, while a toggle is meant to be reversible.

`livenessMs` is how long a session may go without an event before it is shown
as quiet; it is independent of `sessionTtlMs`, which is when the session is
finally dropped.

`node scripts/verify-config-precedence.js` checks that order end to end: it
starts the app against a temporary home whose `config.json` and preferences
disagree, asserts the daemon health and the locked Connection switch, then flips
the watcher and the Claude transcript switch and confirms each toast and a real
daemon restart that keeps honouring the file. It also clicks the locked switch
to prove it cannot be turned on. It opens a window briefly, so it is not part of
`npm test`.

`node scripts/watch-freebuff-turn.js` waits on the database path instead: it
polls `/state` and stops on the first session from Freebuff's own database
(`source: freebuff-db`), so a live local turn is one command rather than manual
polling. `--port` picks an instance, `--timeout` bounds the wait, `--json`
prints a single object, and it exits 2 if no turn arrives.

## Hatching a sprite

`buttercup hatch` generates a transparent PNG with OpenAI Images, stores it in
`~/.buttercup/sprites/`, and swaps it into the running companion. The overlay
keeps its bob and state effects; the generated art replaces the layered body. A
custom sprite is a full-body replacement, so outfits and the things she holds
are not drawn over it. Set `OPENAI_API_KEY` in the shell that runs the command;
the key is never written to her state or logged.

## Security and privacy

- The daemon binds to `127.0.0.1` only and streams updates over SSE with a
  polling fallback.
- The overlay is excluded from screen capture where the OS supports it, and on
  macOS it stays out of other apps' fullscreen spaces, so she cannot appear in a
  screen share or float over a call. **Settings → Personality → Screen
  presence** turns the capture exclusion off if you want her in a recording.
- No telemetry.
- Installed builds check GitHub Releases for updates. The only other outbound
  request is `buttercup hatch`, which sends the prompt to the configured image
  API using your `OPENAI_API_KEY`.
- The watcher is local and never reads file contents.
- The Freebuff and Claude adapters open their local files read-only, inside the
  same machine, and never write to them. Both can be switched off in **Settings
  → Connection → Local session evidence** or in `~/.buttercup/config.json`,
  where an explicit `false` is final. Neither can send a prompt, answer a
  permission request, or report a passing test.
- The composer deliberately cannot send a prompt. It hands a URL to the OS and
  clears the draft only after a successful launch with no intervening edit.
- Buttercup never installs Cursor's `preToolUse` permission hook, so the
  companion cannot approve or deny a Cursor tool call.
- Claude permission decisions are opt-in, scoped to one live request, and
  require the daemon's local control token. The token is a same-user file, not a
  sandbox against malicious local processes.
- Prompt-bearing URLs are never written to logs.
- The Freebuff reader reports only the turn Freebuff recorded; it never fills in
  progress for a turn it cannot see.

## Troubleshooting

- **Buttercup does not appear.** Run `buttercup status`; if the daemon is
  offline, run `buttercup daemon` in a terminal to see the error. Electron must
  be installed (`npm install`).
- **Buttercup is behind your windows.** Click her tray icon. To keep her in front,
  switch on **Float over other windows** in **Settings → Companion & wardrobe**.
- **Port already in use.** Change `port` in `~/.buttercup/config.json`.
- **Shortcut does nothing.** Open **Settings → Shortcuts**. A conflict with
  another app is reported there; choose a different accelerator.
- **Claude connection says installed but no event.** Start a Claude Code
  session. "Connected" requires an event within the last 30 minutes.
- **Codex connection says installed but no event.** Review and trust Buttercup's
  hook definitions with `/hooks`, then start a Codex session. Check that
  `[features].hooks` is not set to `false` in `config.toml`.
- **Hooks are disabled.** Claude's `disableAllHooks` is on. Buttercup leaves the
  settings untouched and reports the disabled state.
- **Allow once / Deny is missing.** Enable **Settings → Connection → Permission
  decisions from Buttercup**. It only appears while Claude's hook is waiting (up
  to eight seconds) and the overlay is connected; otherwise Claude prompts
  normally.
- **Watcher does not react.** Check **Settings → Connection**. Changing the
  watch switch restarts the daemon for you; the watched directory itself is the
  daemon's working directory, so start it from the project root.
- **Update is waiting.** Finish or clear the draft, then use the tray or
  **Settings → Updates** to restart explicitly. Buttercup does not install
  updates behind an open draft.

## Release signing

The release workflow builds unsigned artifacts when optional secrets are
absent. To enable signing and notarization:

| Platform | Secrets |
| --- | --- |
| Windows | `WIN_CSC_LINK`, `WIN_CSC_KEY_PASSWORD` |
| macOS | `MAC_CSC_LINK`, `MAC_CSC_KEY_PASSWORD`, `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, `APPLE_TEAM_ID` |

Until those credentials exist, the macOS instructions lead with the Homebrew tap
(`Casks/buttercup.rb`) because it keeps upgrades in one place — not because it
avoids the warning. Homebrew does not suppress Gatekeeper, and Windows
SmartScreen still warns once for the direct installer.

Signing also changes how a Mac copy updates: a signed one installs new versions
itself, an unsigned one only says that there is one. Buttercup looks for a
developer in her own signature, so the code needs no change for that, but the
cask does: see [packaging/README.md](packaging/README.md).

macOS runs `build/notarize.cjs` after signing and skips notarization when the
Apple credentials are missing. Pushing a `v*` tag that matches `package.json`
builds the installers, smoke-tests each packaged app, writes checksums, and
uploads the `latest*.yml` update metadata. Build locally with:

```bash
npm run dist:win
npm run dist:mac
npm run dist:linux
```

[RELEASING.md](RELEASING.md) has the release path end to end: the version bump,
the changelog entry, every README and site link, the tests, the tag and push,
and the cask bump from the published checksums.

## Verification

```bash
npm test                 # unit and integration coverage
npm run test:shots       # renders the overlay and compares golden PNGs
npm start                # run the overlay from source
npx electron . --smoke-test --no-sandbox
npx electron . --shot artifacts/overlay.png --shot-mode hello --shot-exit
npx electron . --shot artifacts/settings.png --shot-mode settings --shot-exit
```

On Linux, `node scripts/check-appimage.js` connects the agents to the AppImage
that `npm run dist:linux` built, in a temporary home. It closes, updates, and
crashes her, and checks each time that the hooks reach her again and never fail.
It needs FUSE 2 (`libfuse2t64` on Ubuntu).

Her art is drawn by the scripts in `scripts/buttercup-art/`. Draw it again after
changing them; the tests notice layers that are out of date:

```bash
npm run art:buttercup    # her layers, in overlay/characters/buttercup
npm run art:icon         # the icon of the app, the installers, and the site
npm run art:site         # the website's pictures of her, its scenery, and its lettering
npm run art:sheet -- --sheet poses   # a sheet to look over: poses, outfits, effects, faces, or sizes
```

## Uninstall

Use **Settings → Connection → Remove hooks** or:

```bash
buttercup uninstall claude --global
buttercup uninstall freebuff
```

Turn off launch at login, quit Buttercup from the tray, then remove
`~/.buttercup` and the checkout (and `npm unlink buttercup` if linked).

## License

MIT. The Blossom/Ensemble relay, inbox, badges, reactions, and mode features are
intentionally not part of Buttercup; this is a local desktop companion.
