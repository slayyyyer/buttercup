# Changelog

Release notes for every version, newest first. Up to 4.0.0 she was called Buffy.
The current feature list, install steps, adapter setup and configuration live in
[README.md](README.md).

## 6.6.0

- **She has twenty more outfits.** Two sweet capsules add strawberry prints,
  swan skirts, bows, aprons, bright candy colours, and cozy slippers. Buttercup
  now has sixty-four looks to choose from.

## 6.5.0

- **Buttercup now follows Codex.** Connect her from Settings or the CLI and she
  reflects Codex turns, tools, subagents, and permission requests. Codex keeps
  its own approval prompt, and its hook definitions must be reviewed with
  `/hooks` before they run.

## 6.4.0

- **She has twenty more looks.** Ten sweet dresses add strawberries, ribbons,
  poppies and party skirts; a separate alt-scene capsule adds checkerboard,
  plaid, bat prints, safety pins and spooky-cute details. Her wardrobe now has
  forty-four outfits.

## 6.3.0

- **She has thirteen more outfits.** Love letter pairs a heart-print dress with a
  rose cardigan, Puddle jumper brings a raincoat and boots, and Tea garden adds
  a gingham pinafore with a scalloped apron. Ten more looks bring blue checks,
  lemon dots, lavender stars, peach ruffles, mint confetti, rose hearts, daisies,
  cocoa bows, cloud prints, and a midnight star skirt. The wardrobe now has
  twenty-four outfits to mix with her seven colors.

- **You choose whether she floats over your windows.** So far she always did, and
  she still does until you switch off **Float over other windows**, in
  **Settings → Companion & wardrobe** or in her menu. Then your windows can cover
  her. When an agent needs you she comes to the front, while the window you are in
  keeps the keyboard, and she steps back when you have answered. A click on her
  tray icon brings her back at any time. Under Wayland on Linux only the desktop
  itself can keep a window in front, so there the switch is locked.
- **On Windows she no longer gets lost behind your windows.** When you started or
  clicked her while something filled the screen, such as a video or a game, she
  dropped behind everything else and stayed there. Now she stays in front.
- **She is in your screenshots when you want her there.** With **Stay out of
  screenshots and recordings** switched off, she was still missing from them after
  every start, until you changed some other setting. Now your choice in
  **Settings → Personality** holds from the start. Until you switch it off, she
  stays out of them as before.
- **Settings follows the size you choose in her menu.** While it was open, its
  **Size** field kept showing the old one.

## 6.2.0

- **She has five more outfits.** Starry night has a swirly painted night sky over
  a tiny village on the skirt, gold boots, and two buns with stars. Fairy tale is
  a petal skirt with big butterfly wings, ribbon slippers, and flowers all down
  her braid. Mermaid is a shell top and a shimmery skirt of scales that ends in a
  fin, with sea green in her hair. Pajama party is satin pajamas with moons and
  stars, bunny slippers, and a scrunchie. Rock show is a leather jacket, a pink
  tulle skirt, fishnets, and two braids with pink streaks. In each she paints
  something else: a shooting star, a butterfly, a whale, a moon, or a cassette
  tape. Each has a built-in look of its own, and **Settings** shows all eleven
  outfits side by side.
- **On Linux your agents still find her after a restart.** Once you had closed
  her, nothing from Claude Code, Gemini CLI, or Cursor reached her any more, and
  `/buttercup` failed, while **Settings → Connection** still said "connected".
  An AppImage is in a new place each time you open it, and the hooks kept looking
  in the old one. Now she tells them where she is at every start, so connections
  that are already broken repair themselves. While she is closed, the hooks do
  nothing, and your agent does not have to wait for them.

## 6.1.0

- **She has four new outfits.** Midnight rose is a little black dress with lace
  gloves, red cowboy boots, and a rose in her hair. Snow day is a sweater with
  hearts and snowflakes, a tartan skirt, and a side braid. Garden day is green
  overalls, a gingham shirt, and daisies around her bun. Roller rink is a rainbow
  tee, flared jeans, roller skates, and a high ponytail. In each she paints
  something else: a rose, a snowflake, a hummingbird, or a rainbow. Each has a
  built-in look of its own, and **Settings** shows all six outfits side by side.
- **Her hair stays off her brush arm.** In the Cherry dress it cut across her
  wrist when she lifted her brush.

## 6.0.0

- **Everything is called Buttercup now.** In 5.0.0 she had her new name on the
  screen, but not behind it. Now the app, its installers and its folder have it
  too, and so do the `buttercup` command, `/buttercup` in Claude Code,
  `~/.buttercup`, and the Homebrew cask. There are no aliases for the old names.
- **An installed copy brings everything along.** At its first start it copies
  what is in `~/.buffy` and connects Claude Code, Gemini CLI, and Cursor again
  if they were connected. On Windows and Linux it keeps **Launch at login**. A
  week later it deletes what the old copy left behind, unless something there
  has changed since. The Windows installer replaces the old program, its folder,
  and its shortcuts.
- **A few things are up to you.** On a Mac, turn on **Launch at login** again,
  and if you installed her from a disk image, delete the old `Buffy.app`. On
  Windows, pin her to the taskbar again if you had her there. In projects with
  her instructions or hooks, and in a checkout, connect your agents again. In
  your own scripts, change `buffy` to `buttercup` and `BUFFY_` to `BUTTERCUP_`.
  [The README](README.md#coming-from-50-or-earlier) has the commands.
- **On a Mac she tells you when a new version is out.** macOS lets only signed
  apps update themselves, and her builds are not signed, so an update could never
  install there, and she did not say so. Now she mentions each new version once,
  and the tray menu and **Settings → Updates** show how to get it, with Homebrew
  or a new disk image. Copies up to 5.0.0 do not have this yet, so bring them up
  to date by hand once.
- **A plain `brew upgrade` includes her.** The cask said that she updates herself,
  so Homebrew could leave her out.

## 5.0.0

- **Buffy is Buttercup now, and she is a little painter.** The plush robot is
  gone. In its place is a painter with big blue pixel eyes, strawberry-blonde
  hair, a brush, and a heart-shaped palette, still in soft felt but with a crisp
  pixel outline. Your copy takes the new name once; if you had typed a name of
  your own, that one stays. The `buffy` command, the `~/.buffy` folder, and the
  program file keep the old name, so connected agents and **start at login** go on
  working. On Windows the installer renames her shortcuts.
- **What she is doing is what your agent is doing.** She paints at an easel while
  it works, puts a finger to her chin while it thinks, opens her sketchbook while
  it reads, and holds up the finished painting when it is done. Thinking used to
  look like resting. Between jobs she also waters a flower now.
- **She is the only companion.** The other twenty-one are gone. If you had one of
  them on your desktop, Buttercup takes its place, and the name and pronouns you
  typed stay.
- **She has two outfits, each with its own hair.** Studio day is a tie-dye
  sweater, ripped jeans, and two brushes in her bun; the Cherry dress comes with a
  pink cardigan and her hair down. The nineteen old outfits, the bows, hats,
  glasses, and wands, and the switches for single pieces are gone. Looks you saved
  with them stay in your list, marked **from her old wardrobe**, until you delete
  them.
- **A theme colors her pill, her panels, and their buttons.** All it used to
  change was one of her dresses.
- **Her pill stays over her head.** With a panel open while an agent worked, it
  could end up floating well above her. It also stopped repeating itself:
  "Thinking", not "Thinking · thinking".
- **Requests are counted once.** While some were waiting, a second number sat on
  top of her thought bubble.
- **The command line knows her name.** `buffy status`, `buffy hello`, and
  `/buffy` in Claude Code called her Momo, whatever you had named her. They use
  the name in her settings now.
- **Reduce motion holds more of her still.** Her hands kept typing and the
  sparkles kept circling; now her brush and the sparkles rest too.
- **There is a new icon and a [new website](https://slayyyyer.github.io/buttercup/).**
  On the website you can pick what your agent is doing and watch her do it, and try
  on her outfits and colors.
- **Her project moved to [slayyyyer/buttercup](https://github.com/slayyyyer/buttercup).**
  GitHub forwards the old links, so installed copies still find updates. The
  website's old address does not forward, so use the new one above.

## 4.0.0

- **Buffy is a plush felt robot now.** She is redrawn from scratch as a soft
  toy: a fuzzy pink felt head, pink headphones, a pixel-art face on a dark plum
  screen, mitten arms, and stepped boots, where 3.4.0 drew her in flat shapes.
  All 14 poses and all 19 outfits are redrawn the same way, so no look mixes the
  two styles, and the app icon, README art, and site screenshots follow her.
- **She has a tiara.** It is gold with pink heart gems, and a new install starts
  with it over a blue satin princess dress. An update keeps the look you already
  saved; the built-in **Tiara** look in **Settings → Companion & wardrobe** puts
  the new one on.
- **Her bows, other hats, glasses, and wands are put away.** They were drawn for
  the old flat head and are not redrawn in felt, so Buffy stops offering them. A
  saved look that uses them is not rewritten; she just wears it without them.
  Pip and Mallow keep theirs.
- **Her outfits keep their own colours under every theme.** Each theme used to
  tint whatever she wore, so the cranberry dress was only cranberry on Plum. Now
  only the blue princess dress changes colour with the theme.
- **Compact mode shows her arms.** The shorter frame used to leave them out.
- **She takes less work to draw.** Her layers were drawn again from their SVG
  files on every frame; each one is now drawn once and reused. On the same
  laptop without graphics acceleration, a frame at Medium takes 3 ms instead of
  9, and at Huge she runs at 60 frames a second instead of 38.
- **Daily rotation may start over once.** The built-in Primrose, Quiet morning,
  and Night garden looks no longer include the pieces that are put away. If she
  is wearing one of those when you update, rotation goes back to the first look
  once and carries on from there.

## 3.4.0

- **Buffy is drawn from scratch as a plush pink cloud robot.** The cream cloud
  with the plum sash is gone: the head is a scalloped pink hood with round ears,
  the display is wider and darker, and the body is a small plush torso on soft
  boots with pink cuffs. Every outfit and pose was redrawn on the same plush arms
  and crimson outlines so a look still lines up on the new body, and the app
  icon, README art, and site screenshots follow the new character.
- **Her accessories sit on the new head.** The glasses, hats and bows were placed
  for the old proportions and floated off the drawn shape; they are remeasured
  for the bigger head, and the head-area pieces now draw in compact mode too
  instead of vanishing with the shorter frame.
- **Compact mode and the wardrobe thumbnails frame the whole character again.**
  The compact crop treats the full canvas as the frame, so the head is no longer
  cut off at 234×300, and the picker thumbnail uses its own square crop so the
  body is not squeezed into a slot that only fits her head.

## 3.3.5

- **You can prove a connection works.** Every agent in **Settings → Connection**
  now has **Send a test event**: it runs the installed hook with a synthetic
  payload, waits for the daemon to report that session, and says how long the
  round trip took. A launcher left behind by an update no longer looks identical
  to a working one.
- **A hook that could not deliver is not called connected.** The hook health
  record now says whether the daemon received the event, so a failed delivery
  reads as something to repair instead of a fresh, healthy timestamp.
- **She stays out of your screen share.** The overlay is excluded from screen
  capture on macOS and Windows, and on macOS she no longer floats over
  fullscreen apps, so she cannot turn up in a demo or sit on top of a call.
  **Settings → Personality → Screen presence** turns the capture exclusion off
  if you want her in a recording.

## 3.3.4

- **The cloud-turn state is gone.** 3.3.3 added a coarse "cloud turn, out of
  view" state for threads whose Freebuff record looked cloud-executed. A real
  `desktop-v2.db` showed the rule read the wrong column: 67 of 80 threads carry
  `execution_target = 'cloud'` just for belonging to a Cloud account, while
  every recorded turn ran locally, so the state would have announced itself over
  ordinary sessions. Watching that database through a full turn recorded no
  cloud execution at all, so the branch could never fire honestly. It is removed
  along with its settings copy and documentation.

## 3.3.3

- **Every companion reacts, not just Buffy.** The five reactions had hand-drawn
  art on Buffy only, and the other twenty-one friends collapsed them to `idle`,
  `sleepy`, or `happy` before anything was drawn — so an error and a waiting
  turn looked identical. The atlas cast still borrows its nearest drawn body
  cell, but motion, face, and effects now keep the real reaction: a sweat drop,
  a tapping hand, a context squeeze, a waiting clock, and confetti, over every
  companion.
- **Dictation is gone instead of permanently unavailable.** The toolbar button
  was always hidden and Settings could only ever say it could not run, so both
  are removed along with the copy that promised a feature this build never had.
  Typing, the clipboard fallback, and the composer are unchanged, and update
  prompts now defer for a draft or a handoff only.
- **The installer block stops pointing backwards.** Every download link still
  named 3.2.0, two releases behind, and now follows this build instead.

## 3.3.2

- **The welcome screen names the running build.** The eyebrow hardcoded
  "Buffy 2.0"; the main process now passes the version in the window's load
  query, so it is right on first paint and cannot drift from the app.

## 3.3.1

- **A one-command check for a real turn.** `scripts/watch-freebuff-turn.js`
  watches `/state` and reports the first session from Freebuff's own database,
  so a live turn does not need manual polling.
- **Honest scope for the database reader.** The Freebuff section now records
  that threads with `execution_target` `cloud` never write `turn_state` or
  `messages`, so only a local-target turn can be seen.

## 3.3.0

- **Freebuff's own turn record.** Buffy now reads Freebuff Desktop's
  `desktop-v2.db` for each project, read-only, and maps the recorded turn onto
  her states: reasoning, reading, searching, editing, running a command,
  compacting, delegating, a failed tool, and a finished turn. The `AGENTS.md`
  checkpoints are still the explicit source — while one of those events is
  fresh, the database stays quiet and the two share one session instead of
  showing two. Nothing is written to the database and nothing leaves the
  machine. Between turns it only stats each project's database and WAL: an
  unchanged tick opens no database at all, and while nothing is running it backs
  off to `idlePollMs`. A live turn keeps the normal cadence so its heartbeat is
  still checked. **Settings → Connection → Local session evidence** has a switch
  for this source, the Claude transcript source, and the watcher, and the daemon
  card reports what each one last found. A `false` in `config.json` wins over
  all of those switches and locks them.
- **A Claude fallback that needs no setup.** If the Claude hook is missing, was
  removed by an update, or points at a moved install, Buffy tails the newest
  `~/.claude/projects/*/*.jsonl` transcript instead. A tool call with no result
  is working, a finished turn is done, and a call that never returns is
  abandoned after ten minutes. It reports itself as inferred, shares the hook's
  session id, and stays silent whenever the hook is still delivering.
- **Quiet, not gone.** A session with no new event for 90 seconds is marked
  `quiet`. Buffy keeps it in the list and stops presenting it as live work, so
  a five-minute build is not mistaken for a dead agent — and a dead adapter is
  not mistaken for a five-minute build. An unanswered permission request is
  never quiet.
- **No more strobing.** A pose must persist for 250ms and the current pose is
  held for at least 380ms, so a `PreToolUse`/`PostToolUse` pair no longer makes
  her flicker between reading and typing. A calmer pose also cannot interrupt a
  louder one, so a finished tool never wipes a celebration. Her typing hands
  still alternate.
- **Honest about what it can see.** A transcript that goes silent is never
  turned into a question, and neither adapter can celebrate a pass. Only an
  explicit zero exit code still does that.

## 3.2.0

- **The full companion roster.** Fairy, Retro robot, Knight, Fox wizard,
  Little ghost, Red panda, Axolotl, Clockwork inventor, Tiny witch, Star keeper,
  Little vampire, Cloud shepherd, Moon bunny, Wise owl, Tiny pirate captain,
  Ribbon dancer, Sun prince, and Dapper gent join Buffy, Mochi, Pip, and
  Mallow. Each new friend is a 3×3 atlas with all nine shared poses, a
  signature baked-in look, and their own picker portrait.
- **Buffy's dress collection.** Ten new dresses and a pleated Tulip skirt join
  her wardrobe, from Pink princess and Blue princess to Ballet tutu, Moonlit
  tulle, and Cherry sundress. Buffy now has 19 outfits, all pose-aligned across
  her layered art.
- **Portraits keep their shape.** The companion picker and compact overlay now
  size atlas art from the compact crop instead of the full cell, so no
  companion gets stretched horizontally. The picker also shows all 22
  companions with readable names and taglines.

## 3.1.0

- **Two more companions.** Pip is a peach comet fox with a star-tipped tail;
  Mallow is a mint marshmallow bear with a sleepy streak. Both join Buffy and
  Mochi in the picker and support the same nine shared poses. Their extra
  reactions map to the closest hand-drawn mood.
- **A portrait picker.** **Settings → Companion & wardrobe** now shows a live
  portrait card above each companion's name and tagline. The cards are drawn by
  the same character engine as the overlay, not stored screenshots.
- **Wardrobes for the atlas companions.** Pip and Mallow each have two outfits
  and four accessory variants, plus signature built-in looks. Their overlays
  stay aligned across all nine poses and sit above the typing, reading, tea,
  and gardening props.
- **Settings, plain and simple.** The tray and right-click menu item is now
  simply **Settings…**.

## 3.0.0

- **Companion language, everywhere.** The interaction is now `buffy hello`
  (the toolbar says **Say hi to Buffy**). `buffy pet`, `POST /pet`, and the old
  `pet` aliases are gone. `state.json` and `buffy status --json` use
  `companion`; old `pet` keys are not read, so existing state files start fresh.
- **Three more outfits and a warmer hello.** Buffy now has a cloud hoodie, a
  berry pinafore, and starry pajamas. Clicking her plays a short three-beat
  reaction — surprised, heart-eyed, then a soft settle — with a little squash
  and a bow that follows through. Her face screen is larger at every size.
- **Gemini CLI and Cursor connections.** **Settings → Connection** can now
  install, repair, check, and remove hooks for Gemini CLI and Cursor alongside
  Claude Code. Both adapters preserve unrelated settings and hook groups, use
  stable packaged launchers, and keep their own last-event health. Gemini
  returns an empty JSON object on stdout so its strict parser never sees a
  blocking hook; Cursor intentionally does not install `preToolUse`, so Buffy
  never approves or blocks a tool call.
- **Opt-in permission decisions.** Claude Code permission requests can now show
  **Allow once** and **Deny** in the activity card. It is off by default, scoped
  to one live `PermissionRequest`, and never enabled for Gemini or Cursor.

## 2.2.0

- **She has more feelings.** Five new layered reactions: `flustered` when a
  tool reports an error, `tapping` while she needs you, `squish` while the
  context is compacting, `waiting` after a minute of unbroken work, and
  `celebrate` for a verified pass. The atlas companions' nine-cell art maps
  each reaction to its closest hand-drawn mood.
- **Celebration stays honest.** File churn never celebrates. Send it explicitly
  with `buffy celebrate "tests passed"`, or let the Claude hook forward a test
  or build command whose `tool_response` carries an explicit zero exit code.
  The watcher remains inference-only.
- **Jump to the work.** Activity cards now carry the project folder a session
  reported. **Show project** opens it in your file manager; if the folder is
  missing, Buffy copies the session id so it can still be traced with
  `buffy status`.
- **A sound that fits.** Alerts can use a soft two-note chime or the system
  beep, with a volume slider and a **Test sound** button in **Settings →
  Alerts**.
- **She remembers where she sits.** “Move to corner” now checks the active
  corner and remembers it per display, so a second monitor lands where you
  left it.
- **Compact mode reads better.** The current message replaces the state label in
  the pill, the phantom “0” badge is gone, and the full toolbar stays reachable.

## 2.1.1

- **Compact mode fits its window again.** The compact toolbar kept its fixed
size while the window shrank, so choosing Small cut off its right end. The whole
overlay now scales with the chosen size, and the unavailable dictation slot no
longer renders and pads out the toolbar.
- **The update prompt stops coming back.** Buffy only offers a build that is
newer than the one running, remembers a version you put off with **Later** so it
does not ask on every launch, and relaunches after installing so the new version
is the one you actually see.

## 2.1.0

- **She comes in more sizes.** The old 80/100/125% steps are now Small,
Medium, Large, Extra large (150%), and Huge (175%). Choose one in
**Settings → Companion & wardrobe → Size**, or from the new **Size** submenu on
the right-click and tray menus.
- **Small now shrinks the whole window.** The 80% step only applied to compact
mode before, so picking Small left the full window unchanged. Every mode scales
with the chosen size now.
- **A size that does not fit is refused.** Instead of letting her hang off the
screen, Buffy rejects a size whose resting window is larger than the display and
leaves the choices that do fit enabled. The composer and activity panels are
clamped to the work area so a large size cannot lock you out of them.

## 2.0.2

- **She answers to Buffy, only.** The character was still called Nimbus in the
manifest, the built-in looks, the settings defaults and the docs. The character
id, asset folder and preferences key are now `buffy`, and saved wardrobes,
favorite looks, and rotation settings carry over from the old key on first load.
- **A new icon.** The app, tray, and site icons are rendered from her current
layered art instead of the pre-2.0 pink cloud with the crown.

## 2.0.1

- **Dragging no longer makes her grow.** The overlay captures its size once when
a drag starts instead of re-applying bounds on every pointer event, which
Windows was rounding up at display scales above 100%.
- **The status pill sits above her head.** While idle, the overlay measures the
topmost drawn pixel of the current character and art and hangs the pill 8px
above it, so hats, bows, and custom sprites no longer collide with it.
