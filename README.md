<p align="center">
  <img src="docs/logo.svg" width="420" alt="Autopilot for Claude Code: a pixel Claude mascot beside a laptop"/>
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue" alt="License: MIT"/></a>
  <img src="https://img.shields.io/badge/Claude%20Code-plugin-d97757" alt="Claude Code plugin"/>
  <img src="https://img.shields.io/badge/version-0.36.1-informational" alt="Version 0.36.1"/>
  <img src="https://img.shields.io/badge/tests-1667%20passing-brightgreen" alt="1667 tests passing"/>
</p>

<p align="center">
  <b>Stop paying Opus prices for typo fixes.</b><br/>
  Autopilot picks the right Claude model and effort for every message, keeps your prompt cache alive in long chats, and shows your live usage limits above the prompt.
</p>

---

Most Claude Code sessions run every message on the same big model at the same effort, whether you asked it to plan an architecture or fix a typo. Long chats get worse: switching models rewrites the whole cached conversation, and every new task drags the old history along.

Autopilot fixes that automatically. Install it once and keep working the way you do now.

- **Right effort, every message.** A small Sonnet check (about 700 tokens) rates each request. Routine work runs on **Sonnet** and hard problems on **Opus**, each at the effort it needs.
- **Cheap search helpers.** Explore and search subagents run on Haiku: they only find and list, and the main chat does the thinking. Other helpers keep their own model.
- **Cache-friendly by design.** In long chats Autopilot stays on one model, so the prompt cache is never thrown away.
- **Your model when you want it.** Type `?fable` (or `?opus`, `?sonnet`, `?haiku`) to lock a model in one chat, and `?on` to hand it back.
- **Off is really off.** One switch, and Claude Code runs as if Autopilot were not installed.
- **Always know where you stand.** Your 5-hour and weekly limits, with reset times, live above the prompt.
- **Your choice, feature by feature.** ⚙ Settings turns each part on or off, a notice tells you when an update is out, and an update screen, like a phone's, shows what changed once it is installed.
- **A tour.** The ? beside the ⚙ shows how it all works, in eight short moving pictures.

> **Before you install:** Autopilot is free and open source (MIT). It does make some model calls of its own, can run `/compact` on a long chat, and talks to two web addresses. [What Autopilot does on your computer](#what-autopilot-does-on-your-computer) lists all of it.

<p align="center">
  <img src="docs/banner-normal.svg" width="730" alt="The Autopilot bar: the Autopilot: On switch and Max effort above a card showing Sonnet · medium for a normal task, 5-hour session 42%, week 31%, with reset times"/>
</p>
<p align="center"><em>The bar above the prompt in the Claude Code desktop app. In the terminal it is one line of text.</em></p>

## Get started

You need Claude Code, signed in with your Claude account. In Claude Code, run:

```
/plugin marketplace add ImLiquify/claude-autopilot
/plugin install autopilot@autopilot
```

Or from a terminal:

```bash
claude plugin marketplace add ImLiquify/claude-autopilot
```

```bash
claude plugin install autopilot@autopilot
```

Open a new chat. The bar appears above the prompt and routing is on. There is nothing to configure.

### Already have Autopilot? Update it, don't reinstall

Running the install commands again does **not** update an older copy: Claude Code says it is already installed and leaves the old version. This includes copies installed from an `.md` file. Use one of these instead, then restart Claude. Each takes you straight to the newest version, whichever one you have now:

- **In the app:** press **Update** on the *Autopilot … is out* notice above the bar. It downloads and installs by itself in a few seconds, then asks you to restart Claude. It needs no terminal, no `claude` command and no git. (In versions before 0.36.1 the button could fail on a Mac that only has the Claude app; use the installer below once, and it works from then on.)
- **Any version, any install method (also a copy an installer pinned to one version):** download the newest installer and run it. These links always give the newest version: [Windows](https://github.com/ImLiquify/claude-autopilot/releases/latest/download/Install-Autopilot.cmd) (double-click it), [Mac or Linux](https://github.com/ImLiquify/claude-autopilot/releases/latest/download/install-autopilot.sh) (run `bash install-autopilot.sh`), or [a file for Claude](https://github.com/ImLiquify/claude-autopilot/releases/latest/download/INSTALL-WITH-CLAUDE.md) (drop it into a Claude Code chat and say **"install this"**).
- **From a terminal**, if you installed with the commands above:

```bash
claude plugin marketplace update autopilot
```

```bash
claude plugin update autopilot@autopilot
```

Your settings are kept: they live in Claude Code's own plugin storage, which an update does not touch. Do not uninstall Autopilot or remove its marketplace to "start clean": Claude Code may delete a plugin's saved settings when you do.

### Install from a file, or go back to an older version

Every version is on the [Releases page](https://github.com/ImLiquify/claude-autopilot/releases) with its changes and three installers that carry its number. Each of those installs that exact version, or switches to it from the one you have:

| You use | Download | Then |
|---|---|---|
| Windows | `Install-Autopilot-<version>.cmd` | Double-click it |
| Mac or Linux | `install-autopilot-<version>.sh` | Run `bash install-autopilot-<version>.sh` |
| Any system | `Install-Autopilot-<version>.md` | Drop it into a Claude Code chat and say "install this" |

Restart Claude afterwards. To come back to the newest version, press **Update** on the update notice, or run the installer from the latest release. If a version can't be found, the installer changes nothing.

**Plugins only when asked, built in.** Every plugin you install puts its skills' descriptions into every chat, even when you never use them. Autopilot lists other plugins' skills and agents by name with the first line of their description, so Claude still knows what each is for and loads one when you ask for it or when the task clearly matches it. Plugins that load a long text into every chat at the start (Superpowers, Ponytail) skip it until you ask for them. The app's own skills and your own skills are left whole. Turn it off in ⚙ Settings.

**Lean code, built in.** Every chat gets one short rule (about 220 tokens) that cuts the tokens that buy nothing on code work: edit in place instead of reprinting files, keep command output small, no speculative extras, no preamble. It never cuts thinking, reading or polish, and an addition that clearly makes the result better is still made (and named in one line). Writing, advice, design and explanations are left alone and answered in full. Turn it off in ⚙ Settings.

**One free add-on, one click.** On the first chat, Autopilot offers to install graphify (a map of each project, so Claude reads fewer files; needs Python) if you don't have it. Press **Install graphify** or **Not now**. Nothing is installed without your press, and it stays available in ⚙ Settings.

---

## How it works

<p align="center">
  <img src="docs/how-it-works.svg" width="900" alt="Diagram: your message goes to a small Sonnet check, which sends it to Sonnet or Opus, at low to xhigh effort. Guards keep running: model lock, step up, fresh start, effort cap."/>
</p>

### 1. Every message gets the right model

Before Claude starts on your message, Autopilot makes one small Sonnet call that asks: *what model and effort does this need?* Autopilot runs exactly that pick. The check only routes: your messages are answered by Sonnet or Opus, at the setting that fits the task, and never more.

The check picks the **model** by the kind of request, and the **effort** by how much thinking this request needs, on either model, from low up to your Max effort setting:

| You ask for | Model |
|---|---|
| Start the server, a typo, a rename, a quick question, routine features, tests, a bug whose cause is given | **Sonnet** |
| Design, writing, advice, unclear bugs, planning, security, code reviews, heavy animation, a whole app | **Opus** |

| The task needs | Effort |
|---|---|
| No real thinking: a fact, small talk, an exact change you spelled out | **Low** |
| Ordinary work with a clear answer: a routine build, a normal change, a small correction, a quick opinion | **Medium** |
| Real judgment or reasoning: a redesign, writing that matters, a bug with no known cause, a plan with trade-offs, a code review | **High** |
| The hardest problems: a new system's architecture, security, payments, a tricky algorithm, a bug earlier fixes did not solve | **Extra** |

No kind of request has a fixed effort: the check decides from what this task needs. Your **Max effort** setting is the ceiling: set it to High and nothing goes above high.

**New versions need no update.** When a new Opus, Sonnet, Haiku or Fable comes out, Autopilot uses it as soon as your Claude app knows it, also when the app's model menu is still on an older version. If the menu is on a newer version than that, the menu's version is used. New chats start on the newest version. A chat that is already running moves to it when it is shortened or after an hour away, so it is never re-read in full just for that. To stay on an older version, use `/route off` or switch Autopilot off.

**You never have to pick a model.** The check (a small Sonnet call, about 700 tokens) names the kind of request, and each kind has its setting:

- **Small talk, quick facts, mechanical changes** (a typo, a rename, run a command) and **small, clearly specified coding jobs** run on Sonnet.
- **Anything judged by its quality** runs on Opus: advice, opinions, writing or editing text, design, open-ended features, a bug with no known cause, planning, reviews. Short does not mean simple: "make this look better" goes to Opus.
- A message with files or images attached goes to Opus unless the text alone makes it mechanical, because the check cannot see them.

Three guards sit on top:

- **Low effort for quick questions and mechanical changes,** whatever Claude Code's own setting is.
- **Within one task the model stays put.** Each model keeps its own cached copy of the chat; a switch makes the new model read the whole chat at full price, which costs more than a cheaper model saves on a follow-up. So "make it a bit bigger" stays on the model the task started on.
- **A new task can move down.** When the check sees you have started a different task that needs only Sonnet, the chat moves to Sonnet: straight away in a short chat, and in a longer one after shortening it in place first, so the switch re-reads only the short summary.
- **A correction is not a failure.** "That's not what I meant" or "not how I wanted it" is you explaining, not Claude getting it wrong, so it never raises the model or effort by itself: the check rates the corrected request like any other.

Most of the saving comes from keeping chats short (section 4). Want it cheaper still? `/route sonnet` runs everything on Sonnet.

Short replies like "yes" or "go on" keep the model you're already on. The check is rate-limited to 60 an hour, and if it ever fails, the message keeps the current route (or your own model and effort on a first message).

#### Lock a model in one chat

| You type | What happens |
|---|---|
| `?fable` | Locks Fable in this chat. Nothing is sent to Claude |
| `?fable plan my launch` | Locks Fable and sends "plan my launch" to it |
| `?opus`, `?sonnet`, `?haiku` | The same for those models |
| `?on` | Unlocks: Autopilot picks again from your next message |

You hold the model; Autopilot still picks the effort for every message and still shortens long chats. It never changes a locked model, not even when Claude gets stuck. The lock belongs to that chat only: other chats and new chats never see it. It comes back when you reopen the chat (on older Claude Code versions it may not), Autopilot carries it over when it shortens or clears the chat itself, and a `/clear` you type ends it. Typed while Claude is replying, it starts with your next message. `/lock fable` and `/lock off` do the same. Locking or unlocking in a long chat makes the new model read the whole chat once, so it is cheapest early in a chat.

### 2. Long chats keep their cache

Claude Code caches your conversation so each new message only pays for what's new. **Switching models throws that cache away** and re-writes the whole conversation, which costs roughly 30× a normal turn in a long chat.

So once a chat passes about 30k tokens (you can change this in ⚙ Settings), Autopilot **stays on its model**. Effort can still go up or down (that keeps the cache), but the model stays put. The bar says so, with how many tokens a switch would re-read. This is not the lock you set yourself with `?fable`: the 🔒 is only shown for yours.

**This never costs you quality.** It only holds a chat on its model when the task needs the same model or a weaker one. When the chat gets a task that needs a stronger model (Sonnet to Opus), Autopilot first shortens the chat in place with Claude Code's own `/compact`, then the stronger model takes over. You stay in the same chat with its latest messages, so nothing has to be re-explained, and the switch re-writes only the short summary instead of the whole chat. With **Ask me before shortening a chat** on, a card asks first: **Shorten** does this, **Keep going here** runs the task on the stronger model without shortening. If the message has files attached, it switches without shortening. The model is also free to change right after any `/compact` and after an hour away, because the cache is being rebuilt then anyway.

<p align="center">
  <img src="docs/banner-locked.svg" width="730" alt="The bar with the model locked: Opus · low, locked: a switch re-reads 182k"/>
</p>

### 3. It steps up when Claude is stuck

The check's guess is checked against what actually happens. Autopilot moves effort **straight up to high** (then Sonnet to Opus) when:

- the same command fails twice,
- Claude keeps re-editing the same spot.

What you say never triggers it: a correction is you explaining what you want, so the check simply rates the corrected request.

If Claude gets stuck mid-reply in a long chat, switching models right then would re-write the whole cache, so it doesn't. Instead your next message shortens the chat and continues on the stronger model, as described above (or offers to, if you have Ask me first on). A toast tells you this; there is nothing for you to do.

### 4. Long chats are shortened in place

Every message re-sends the whole chat. A big chat therefore costs more on every message, and answers get vaguer as it grows. Autopilot handles this two ways, depending on whether you are still on the same task:

- **Same task, very long chat** (the chat itself, above what every new chat starts with, passes about 100k tokens). Autopilot runs Claude Code's own `/compact`, told to keep your exact requests and preferences, decisions, files, open errors and what is half-done. You stay in the same chat: the older part becomes a summary and the latest messages stay as they are, so Claude carries on without you re-explaining anything. This runs when Claude finishes a turn, while the chat is still cheap to summarize, so it also covers messages with files or images. If that did not run, it happens on your next message instead, which is then sent on the shorter chat.
- **A new, unrelated task** (chat over about 60k tokens, and the check judges your message unrelated). The old details would only add cost, so Autopilot runs `/compact` with a short summary. You stay in the same chat, your old messages stay, and your message is then sent.

Both sizes can be changed in ⚙ Settings (Sooner, Normal, Later or Never). They count only the conversation, not the setup each chat starts with: the smallest first reply Autopilot has seen.



This happens by itself. If you would rather check first, turn on **Ask me before shortening a chat** in ⚙ Settings. A card then asks: **Shorten** goes ahead, **Keep going here** sends your message in the current chat as it is and asks again once the chat has grown another 50k tokens.

When Claude Code shortens a chat by itself, for example in the middle of a very long job, its summary gets the same careful instructions.

**Nothing is deleted, and `/clear` is never used** unless you choose Compact + Clear in ⚙ Settings. Neither case runs while Claude is still working or on a message with images or files attached (they could not be re-sent; past 150k Autopilot shows a reminder to type /compact instead). A new task never triggers on short replies like "yes" or "still broken". Set either case to Never in ⚙ Settings.

### 5. Effort never runs away

The check picks the effort for each message; your **Max effort** setting is the only ceiling (Claude Code's own effort setting is not used while routing is on). Only `+high`, `+opus`, `+extra`, `/route` or a step up after a stuck run can pass it. `max` effort is always lowered to `xhigh`. Click **Max effort: High** above the bar to set your own ceiling: the choices appear beside it, the current one ticked, and **Done** closes them. The cap holds even with routing off.

The **Autopilot: On** switch on the left of that row turns the whole mod off and on in this chat (⚙ Settings has a switch for all chats). Off is normal Claude: your own model and effort from the app, every skill with its full description, every tool, full command output and Claude Code's own shortening. No model checks, helper agents, project maps, usage readings, notices or log. The bar shrinks to the switch:

<p align="center">
  <img src="docs/banner-off.svg" width="730" alt="The bar switched off: only Autopilot: Off remains"/>
</p>

**Minimize.** Click **▾ Minimize** (top right of the bar) to shrink the card to a single strip: the crab with the model and effort, the 5-hour and Week meters, and your lifetime tokens. The switch, Max effort and settings are hidden until you click the arrow at the right end to expand again. Update notices and the "Shorten this chat?" card still appear. The strip is always one line: in a narrow chat column (a side panel open, or the VS Code sidebar) it leaves out the lifetime count first, then the little bars, then the week, and the model's name last. Your choice is remembered across restarts, but is read when a chat starts, so chats already open need a restart to pick it up. The button is hidden while Autopilot is off.

<p align="center">
  <img src="docs/banner-heavy.svg" width="730" alt="The bar on a heavy task, Max effort opened: Low, Medium, High, a ticked Extra high and Done above a card showing Opus · xhigh with the Extra effort tag"/>
</p>

If you switch it off in the middle of a chat, everything stops at once, but the short rules and the shortened skill and tool lists that chat started with stay in it until you clear it: taking them out would mean paying for the whole chat again. A new chat has none of it.

### 6. Settings

The ⚙ under the bar opens **Settings**. In the desktop app **Autopilot Settings** rises out of the bar, with its sections on the left, and **Done** lets it sink back in. In the terminal, VS Code and on the phone it is a card under the bar with the same sections as tabs, until you press **Done**. The sections are **General**, **Saving tokens**, **Swarms**, **Long chats**, **Alerts**, **Tools**, and **Before and now** (the average usage and time per message, worked out from Claude Code's own chat files on your computer). Everything is saved for all your chats at once. **Reset all settings** under General puts every option back.

The **?** beside the ⚙ plays a short tour: eight moving pictures, each with a line on what to press in the bar. Next moves on, and when you finish, the ? glows softly three times. It opens by itself once, on a first install or after the update that added it.

**Switches**, each with an On/Off button:

| Option | On (default shown in brackets) | Off |
|---|---|---|
| Lean code (On) | One short rule cuts tokens on code work; writing and advice are answered in full | No rule is added |
| Plugins only when asked (On) | Other plugins' skills and agents are listed by name and load when you ask for them; Superpowers and Ponytail skip their start-up text | Every plugin loads its full descriptions into every chat |
| Load rarely used tools only when needed (On) | The descriptions of 15 rarely used tools (publishing artifacts, inline widgets, plugin suggestions and the like) wait behind Claude's tool search. Claude can still use them, with one extra step | They go out with every message |
| Pick the best model for each message (On) | Autopilot picks the model and effort | Claude uses the model you picked yourself. The effort cap still applies |
| Ask before compacting, or before compacting or clearing with Compact + Clear (Off) | A card asks first; you choose Clear, Compact or Keep going | It happens by itself |
| Try harder by itself when Claude gets stuck (On) | Effort, then the model, goes up one step when a command keeps failing or Claude keeps re-editing the same spot | Stays where it is until you type `+high` or `+opus` |
| Use the cheapest model for file searches (On) | Search helpers run on Haiku | Search helpers use your main model: costs more, searches slightly better |
| Swarm big jobs (On) | A big job in separate parts is planned by Opus and done by several Sonnet helpers at the same time; Opus checks the whole. Stops starting by itself if the last five swarms cost more than they saved | One Claude does the parts one after another |
| Helpers in a swarm (Up to 5) | The most helpers at the same time: 3, 5 or 8. More finish sooner and use your 5-hour limit faster while they run | |
| Hand long jobs to a helper with its own small chat (Off) | A long build or a bulk file job goes to a Sonnet helper; your chat's model briefs it and checks the result. Pauses by itself if the last five hand-offs cost more than they saved | All work stays in your chat |
| Map each project so Claude reads fewer files (On) | graphify keeps a code map of each project | No map is made or updated |
| Keep a log of why each model was picked (On) | `trace.json` keeps the last 300 entries: each decision, with the first 60 characters of the message, and what each finished message ran on, its steps and its cost | Nothing is logged |
| Tell me when an update is out (On) | Checks GitHub once per chat | No check |
| Warn me before I reach a usage limit (On) | A notice at 80% and at 95% of your 5-hour or weekly limit | No notice |
| Tell me about other chats (On) | A card above the bar when another chat finishes, needs your answer or stops with an error, and a pencil for messages you left unsent. Desktop app only | No card, no pencil |
| Trim repeated lines in command output (Off) | When a command prints the same line many times, or a progress bar, Claude reads one copy and how many times it repeated. Unique lines and errors are always kept | Claude reads the full output |

**Sizes**, each a row of choices. The line under each row shows the exact number:

| Option | Choices (default **bold**) | What it means |
|---|---|---|
| Shorten a chat when it gets long | Sooner (70k) · **Normal (100k)** · Later (150k) · Never | Claude re-reads the whole chat for every message, so long chats cost more each time |
| Shorten the chat when I switch to a different task | Sooner (40k) · **Normal (60k)** · Later (100k) · Never | Only for a new, unrelated task. Runs `/compact` with a short summary |
| Stop switching models once a chat is | **Short (30k)** · Medium (60k) · Long (100k) | Switching models in a long chat costs about as much as 30 normal messages. Effort can still change, and the model can again after `/compact` or an hour away |
| How to shorten a chat | **Compact only** · Compact + Clear | Compact + Clear: a long chat on the same task is still compacted, but a switch to a new task clears the chat and starts fresh from a full handoff note: a checklist the chat's own model fills in (goal, your requests and preferences, decisions, files changed, how to run and test, what failed, the next step), plus every message you typed, word for word, every file Claude edited, and how to reopen the old chat. Notes are also saved in Autopilot's `handoffs/` folder (see [Files it writes](#what-autopilot-does-on-your-computer)). If the app refuses the clear, the chat is compacted instead |

**Check what uses tokens** (the *Clean* button in ⚙ Settings, or type `/clean`) is a full check of everything that adds tokens to your chats. It makes no model calls except one small Haiku read of your CLAUDE.md:

- **This month's chats:** what a new chat usually starts at, and how many grew past 150k tokens, measured from your own chat logs.
- **Not used:** plugins and skills installed for 14 days or more and not used in the last 30 days of chats (a skill run, a slash command, an agent or a connector tool). Ones you used on only a day or two are listed but not ticked.
- **Duplicates:** a skill installed on its own and inside a plugin. A copy you still use is listed but not ticked.
- **Broken:** a plugin turned on but missing, a plugin with nothing in it, or a skill link that leads nowhere.
- **Costly hooks:** plugins or `settings.json` hooks that run on every message you send or every reply Claude finishes. A Stop hook can make Claude keep working after it is done.
- **CLAUDE.md files:** your global one and the files it imports with `@`, and the CLAUDE.md of each project you worked in this month, when they are long. Haiku also checks the global one for rules that name things you don't have, or that contradict each other.
- **Memory:** a project's memory index that has grown big (it loads in every chat there).
- **MCP servers and your own agents and commands** that you have not used in 30 days.

Each item says why and roughly how many tokens it adds to every message, and the card adds up what the ticked ones save. Two ways to act on it: **Turn off** for plugins and skills, or **Fix with Claude** for the rest (shortening a CLAUDE.md, cleaning memory, removing a hook or an MCP server). Fix with Claude sends the list to the chat, and Claude goes through it with you one change at a time, changing nothing until you say yes.

For Turn off, untick anything you want to keep and press the button: plugins are switched off in `settings.json` (a backup is saved first) and skill folders move to `~/.claude/autopilot/skills-off`. A second question then asks whether to **Delete** them for good (plugins are uninstalled, skill folders removed) or **Keep turned off**. `/clean restore` turns back on everything still turned off. Restart Claude Code afterwards. Plugins the desktop app manages are only reported, with a note to remove them in its plugin settings.

### 7. Update notices

When a chat starts, Autopilot compares its version with the one on GitHub. If GitHub has a newer one, a small notice appears above the bar: **Autopilot 0.21.0 is out**, with **What's new**, **Update** and **Later**. What's new lists every change since your version, from [CHANGELOG.md](CHANGELOG.md). Update runs `claude plugin marketplace update autopilot` and `claude plugin update autopilot@autopilot`; restart Claude Code afterwards to use the new version. If you went back to an older version with an installer, Update takes you to the latest again. A copy that stays on its old version is pointed at GitHub again and updated once more. If that fails too, the notice tells you what to do yourself. Later hides it for that chat. Nothing updates without your click.

### 8. Notices about your other chats

When you work in several chats at once, a card above the bar tells you when another one **finished**, **needs your answer** or **stopped with an error**, with its name, its project and how long ago. **Open** (or a click on the card) takes you to that chat; **✕** dismisses it in every chat until that chat moves on.

With more than one, the newest is in front and the others peek out behind it. Point at the stack and they fan out into a list; move away and they fold back. **Clear all** shows above them, also when there is only one. A chat that waits for you or stopped with an error stays until it moves on, however long ago that was; one that finished more than a day ago is left to the sidebar.

The **bell** on the bar counts the chats that are waiting. Press it and the notices slide away behind the bar, in every chat at once; press it again and they come back. While they are away the bell is crossed out and its number turns grey. It works with nothing waiting too: a crossed-out bell keeps new notices away and only counts them.

A **pencil** stands beside the bell while another chat holds a message you typed but did not send; its blue number counts them. Press it for the list, with the first words of each. **Continue** takes you to that chat, where your text still stands. Your notifications stay where they are, under the drafts. A draft cannot be removed from here: it leaves the list when you send or empty the message. Text on the new-chat page is not counted, as there is no chat yet.

This works in the Claude desktop app, which knows the state of your chats. It uses no tokens. Turn it off in ⚙ Settings, under **Alerts**: *Tell me about other chats*.

### Extras

- **Everything is in ⚙ Settings.** Nobody has to know a command: the settings card has buttons for *Why did my messages get these models?*, *Shorten this chat now*, *Lean code*, graphify and *Clean*, each with one line saying what it does. Clean's findings open right under its button: what to turn off (ticked when unused, unticked when it's your call) and the other suggested changes, which *Fix with Claude* works through with you.
- **Why this model?** `/why` lists the last few messages of this chat with the model, its version and the effort each one got, and the reason, in plain words. It also shows when the chat was shortened.
- **Limit warnings.** A toast at 80% and again at 95% of your 5-hour or weekly limit, with the time until it resets, so a long task is not cut off half-way. Once per limit window, across all your chats. Turn it off in ⚙ Settings.
- **The number the app shows.** The 5-hour and weekly figures come from the Claude app itself, so extra allowance and a usage reset are in them within half a minute. Where the app cannot be asked (the terminal, VS Code), Autopilot reads your account.
- **Before and now.** ⚙ Settings has a table with the average usage and time of a quick, a medium and a big message, before this version and since, with Autopilot on. A change is shown once a size has 5 messages.
- **This chat's size on the bar.** The bar shows how many tokens Claude re-reads for every message in this chat. When that number is big and you are starting something new, a new chat is cheaper.
- **Swarm.** A big job that splits into separate parts (tests for many modules, several pages, many documents, a check of a whole project, research on several topics) goes to a swarm. Opus plans it, decides what the parts share and writes a brief for each. Sonnet helpers do the parts at the same time, each in its own small chat and on its own files. Opus then checks the whole and fixes what is off. The same check that picks the model decides this from your message; `/swarm <job>` starts one yourself. The bar shows how many helpers are working. No swarm starts by itself for small jobs, with files or images attached, in a chat where you locked a model, when 85% of the 5-hour limit is used, or after five that together cost more than they saved. A swarm is done sooner, and it uses your 5-hour limit faster while it runs, because several helpers work at once.
- **Hand-off (off unless you turn it on in Settings).** A long build or a bulk file job goes to a Sonnet helper with its own small chat, so its steps stop re-reading your chat. Your chat's model writes the brief, checks the result and polishes it. Each hand-off is measured, and they pause by themselves if they stop saving. `/delegate <job>` does it by hand.
- **Coding team.** `/team <goal>` runs a builder, a tester and a reviewer agent in turn. The reviewer can send work back for up to 3 rounds.

---

## Commands

| Command | What it does |
|---|---|
| `/lock fable` · `/lock opus` · `/lock sonnet` · `/lock haiku` | Lock a model in this chat only (the same as typing `?fable`) |
| `/lock off` | Back to Autopilot (the same as `?on`) |
| `/route auto` | Automatic routing (the default) |
| `/route opus` · `/route sonnet` | Always use one model |
| `/route off` | Your own model. The effort cap still applies |
| `/fresh on` · `/fresh off` | Turn shortening on a new task on or off |
| `/why` | Why each recent message got the model it did |
| `/swarm <job>` | Opus splits a big job into parts, Sonnet helpers do them at the same time, Opus checks the result |
| `/delegate <job>` | Hand a long job to a helper with its own small chat, then check its work |
| `/team <goal>` | Builder, tester and reviewer agents work a coding goal together |
| `/clean` · `/clean restore` | Find unused, duplicate or broken plugins and skills, turn them off, then ask to delete · undo the turn-off |

**Per-message overrides.** Start a message with one of these to skip the check:

| Prefix | Runs on |
|---|---|
| `+opus` | Opus · high |
| `+sonnet` | Sonnet · medium |
| `+high` | Current model at high effort |
| `+extra` | Opus · xhigh |

---

## In the terminal

The same information as one line above the prompt:

```text
🤖 Opus 5.6 Medium · normal task │ 5-hour session ▓▓▓░░░░░ 42% · resets in 2h 14m │ Week ▓▓░░░░░░ 31% · resets in 3d 20h
```

---

## Requirements

- **Claude Code** with plugin support, signed in with a Claude account. The usage bar reads the same numbers as `/usage`.
- **Optional:** `node` on your PATH, for the lifetime-token count on the bar.
- **Optional:** graphify. If it's installed, Autopilot builds and refreshes a code graph in each project after edits. This makes no model calls. Without graphify, this step is skipped.

## What Autopilot does on your computer

A full list, so you know what you are installing.

**Model calls it makes on your account** (these count toward your usage limits):

| When | Model | Size |
|---|---|---|
| Each message you type (at most 60 an hour) | Sonnet | about 700 tokens |
| Checking which version is the newest (at most every 6 hours) | The one in the app's menu | a few words |
| Shortening a chat | Your current model, through `/compact` | reads the chat and writes its summary |
| Shortening a long chat | Claude Code's own `/compact` | the same call `/compact` makes |
| Pressing **Clean** | Haiku | reads your global CLAUDE.md once, about 2-4k tokens |

It also changes which model and effort your own messages run on. That is the point of the mod; ⚙ settings or the On/Off switch stop it.

**Changes to your chats:** shortening runs `/compact` on the chat and re-sends your message there. Autopilot runs `/clear` only if you chose *Compact + Clear*, and never starts another chat. With *Plugins only when asked* on, the list of other plugins' skills and agents Claude reads is shortened to their names; the plugins themselves are not changed.

**What it reads from the Claude app:** the names and states of your other chats, every 5 seconds, for the notices about them. It stays on your computer; what is said in those chats is not read. While you type, each chat also writes down the first 80 characters of its own unsent message, so your other chats can list it; that stays on your computer too, and goes when the message is sent. Turn it off in ⚙ (*Tell me about other chats*).

**Changes to your files:** pressing **Update** on a copy that an installer pinned to an older version, or that is stuck on one, points the `autopilot` entry in `~/.claude/settings.json` at the newest version, and changes nothing else in it.

**Web addresses it contacts** (none while it is off):

| Address | Why | How often |
|---|---|---|
| `api.anthropic.com/api/oauth/usage` | Your 5-hour and weekly usage, the same numbers `/usage` shows. It uses your Claude sign-in, handled by Claude Code; the mod never sees your token | Every 5 seconds while Claude works, every 30 seconds otherwise. If it fails, it waits longer each time (up to 10 minutes) and the bar says "usage unavailable" rather than showing old numbers |
| `raw.githubusercontent.com/ImLiquify/claude-autopilot/...` | Checks for a newer version, and reads `CHANGELOG.md` when there is one. Nothing about you is sent | Once per chat start (turn off in ⚙) |

**Programs it runs:**

| Program | Why | When |
|---|---|---|
| `node bin/lifetime.js` | Adds up your lifetime tokens from Claude Code's own files on your computer (`stats-cache.json` and chat logs). Only the total is shown; nothing is sent anywhere | After each reply |
| `node bin/steps.js` | Works out the before and now table in Settings, from the last 30 days of chat logs. Nothing is sent anywhere | When you open ⚙ Settings |
| `graphify update .` | Builds a code map in your project, in a `graphify-out/` folder inside it. No model calls | When a chat opens in a project with no map, and after Claude edits files. Only in git projects or folders that already have a map, never in your home folder (turn off in ⚙; skipped if graphify isn't installed) |
| `claude plugin marketplace update` / `claude plugin update` (or `marketplace add`, for a copy stuck on an old version) | Installs an update. Without a `claude` command on your computer, it first asks the system where the Claude it runs in is (`powershell` or `sh`) | Only when you press **Update** |
| `node bin/clean.js` | Lists your plugins, skills, agents and commands, reads `settings.json`, `~/.claude.json` (MCP servers), CLAUDE.md files and memory indexes for their size, and reads the last 30 days of chat logs for what was used and how big chats got. Nothing is sent anywhere | Only when you press **Clean**, **Turn off** or **Delete**, or type `/clean restore` |
| `claude plugin uninstall` | Removes a plugin you chose to delete | Only when you press **Delete** |
| `uv tool install graphifyy` (or `pipx install graphifyy`, or `python -m pip install --user graphifyy`: the first one your computer has) | Installs graphify | Only when you press **Install** for it |
| `rundll32 url.dll,FileProtocolHandler claude://…` (Mac: `open`, Linux: `xdg-open`) | Shows the chat a notice is about, by the Claude app's own link to it | Only when you open a notice about another chat |
| `graphify --version` | Checks whether graphify is installed | When you open ⚙ Settings |

**Files it writes,** in an `autopilot/` folder beside the installed plugin, never sent anywhere:

| File | What's in it |
|---|---|
| `usage.json` | The latest usage reading, shared between your open chats |
| `trace.json` | The last 300 entries: routing decisions, with the first 60 characters of each prompt, and the model, effort, steps, cost and size of each finished message (turn off in ⚙) |
| `on.json` | When Autopilot was on in which chat, for the cost comparison |
| `handoffs/` | With Compact + Clear, a copy of each handoff note a cleared chat started from |
| `skills-off/`, `clean-off.json`, `settings-before-clean-*.json` | Skills you turned off with Clean, the list `/clean restore` undoes, and a copy of `settings.json` from before each turn-off |

Your settings are kept in Claude Code's own plugin storage. A lock, or Autopilot switched off in one chat, is kept in that chat's own file. Graphify adds `graphify-out/` to each project, as described above. In a git project, Autopilot also adds `graphify-out/` to `.git/info/exclude`, git's private ignore list, so the map never ends up in your commits and nothing shared (like `.gitignore`) is changed.

**Make Claude use the map.** The map only saves tokens if Claude reads it before opening files. In a chat whose folder has a map, Autopilot adds a one-line rule to Claude's instructions telling it to query the map first (skipped if your `~/.claude/CLAUDE.md` already has a graphify rule). Nothing is written to your files.

**What Claude sees:** the `autopilot:builder`, `autopilot:tester` and `autopilot:reviewer` agents used by `/team`, and the `autopilot:worker` and `autopilot:expert` helpers used by swarms and the hand-off.

## FAQ

**Does the check cost more than it saves?**
It's about 700 tokens on Sonnet per message. It picks the effort and spots new tasks, so a long chat can be shortened when you change task, which is where most of the savings come from.

**Will it ever pick a model that's too weak?**
The check is told to name the higher setting when it is torn, Opus handles anything that needs deep reasoning. If Claude gets stuck, Autopilot steps up by itself, and you can always prefix `+opus` for high effort.

**Can I turn it off?**
Each feature has an On/Off button in ⚙ settings. The **Autopilot: On** switch turns the whole mod off in this chat, and ⚙ Settings has one for all chats. To remove it, run `/plugin` and uninstall it.

**Does it cost money?**
The mod is free. Its own model calls, listed above, count toward your Claude usage like any other message.

## Development

```bash
claude plugin test
```

```bash
claude plugin validate
```

Routing rules live in `hooks/logic.ts` (pure functions, unit-tested). The hooks are in `hooks/register.tsx` the bar drawing is in `hooks/banner.ts` and the tour in `hooks/tour.ts`. The images in `docs/` are drawn by the mod's own `bannerSvg`.

## License

MIT © Mohamed Kaiser
