# Changelog

Each version's changes, newest first. Autopilot shows the lines under every version newer than yours when it tells you an update is out ("What's new"). Every version is also a [release](https://github.com/ImLiquify/claude-autopilot/releases) with one-click installers, so you can go back to any of them.

## 0.27.31 (2026-12-11)
- In the desktop app, Settings no longer pulls you back up while you scroll. The app kept the last thing you clicked (a switch, a button or the ⚙) selected and scrolled back to it every time the band redrew, which happens on every scroll step. A click now leaves nothing selected.
- The switches stay: Autopilot in the bar and each option in Settings are still on/off switches you click.
- In VS Code and the phone app, the On/Off word beside each switch is a button you can press. The switch there could not be clicked, so nothing happened.
- The ⚙ stays under the bar while Settings is open (press it or Done to close Settings).

## 0.27.20 (2026-12-09)
- In VS Code, the rows in Settings have room between them (switches and buttons touched the row above).
- The highlight behind a switch while the pointer is over it is now centred on the switch (it hung below it).

## 0.27.17 (2026-12-09)
- The Autopilot button is now a switch (design from Uiverse.io by SelfMadeSystem, MIT; a small clear pill, the dot turns green when on): click the switch itself, and it moves at once, to turn Autopilot off or on in this chat only; other chats keep it. Turning it off in every chat is in ⚙ Settings ("Autopilot in all chats").
- Every On/Off option in Settings uses the same switch. A switch is highlighted in its own pill shape while the pointer is over it, so you can see it can be pressed.
- Settings no longer jumps back to the top while you scroll it, and after you change an option it stays at that option.
- Settings is regrouped and shorter: Autopilot, Saving tokens, Long chats, Alerts and help, Tools, with short labels and a one-line hint where it helps. Fewer outlines: one around Settings, none around the ⚙ or inside Settings.

## 0.27.2 (2026-12-07)
- Shortening happens once per need: compact OR clear, never both. When a turn ended in a long chat while your next message was waiting to be shortened, both could run back to back. Now the second one sees the chat was already shortened and stands down. A /compact you type yourself counts too.
- With Compact + Clear, a new task in a chat that is already past the "long" size is cleared, like any other new task, instead of compacted. Compact only still only compacts.
- A cleared chat starts clean: the old chat's "Keep going" choice and a pending step-up no longer carry over into it.
- A message starting with "/" (like "/usr/bin is missing…") is never held back for shortening, so it can't be lost. If the app ever refuses one of Autopilot's re-sends, your text goes back in the message box.
- Update no longer says "installed" when the old version stayed in place; the notice stays, and its message tells you the install file to use. The README now explains how to update an older copy (including one installed from an .md file) without losing your settings.
- Fixes found by about 40,000 random tests: trimming repeated lines could make output longer, /clean restore crashed on a damaged undo file, Clean and the lifetime count could fail on broken settings or log files, /why could split one entry across lines, and the usage bar could come out blank on a bad reading.

## 0.27.1 (2026-12-07)
- Clean up works with very long chats: a chat log over 512 MB stopped the scan with "Cannot create a string longer than…". Logs are now read in pieces, so any size works, and a full scan takes a few seconds.
- The lifetime token count on the bar works again with very long chats too, and on a new install that has no usage history yet.
- A failed scan names node only when node is actually missing.
- The handoff note for Compact + Clear keeps the start of one very long message instead of leaving all your messages out, and no longer counts an earlier summary as something you typed.

## 0.27.0 (2026-12-07)
- New in Settings, "How to shorten a chat": Compact only (as before, the default) or Compact + Clear. With Compact + Clear, switching to a new task in a long chat clears it and starts fresh from a full handoff note, so each message costs less and Claude stays focused. The note has three layers so nothing is missed: a checklist the chat's own model fills in (goal, your requests and preferences, decisions, files changed, how to run and test, what failed, the next step); every message you typed, copied word for word, and every file Claude edited; and how to reopen the old chat. A long chat on the same task is still only compacted. If the app refuses the clear, the chat is compacted instead.
- Every summary now keeps how your project is run, built and tested (the exact commands, and the environment such as a venv), so Claude does not forget how to start your server after a chat is shortened.
- New in Settings, off by default: "Trim repeated lines in command output". When a command prints the same line many times, or a progress bar, Claude reads one copy and how many times it repeated. Unique lines and errors are always kept.

## 0.26.5 (2026-12-07)
- The usage bar follows a usage reset: a newer reading from Anthropic's usage endpoint now wins even when it is lower, so the bar drops right away instead of holding the old higher figure until the window ends. A chat's own figure can still only raise it.
- A narrow chat column looks tidy: the two cards are one width, so they stack as an even column and shrink alike, and the minimized bar keeps the meters and Expand right-aligned when they wrap to a second line.

## 0.26.4 (2026-12-06)
- Superpowers' start-up text is held back when it arrives wrapped in JSON too: before, that form slipped past "Plugins only when asked" and added about 900 tokens to every new chat and every shortened one.
- The check was tested on 61 real-style messages and tuned: a bug described by its symptom ("it shows undefined", "the page is blank") goes to Opus at high; anything with payments gets Extra high; rewording text ("make it shorter", "more casual") stays on Opus; a whole game or app in one go goes to Opus; a big life or business decision gets high; repeating a small edit elsewhere stays low; reviewing one module stays in your chat.
- A new lighter task in a chat that is long enough to lock its model, but below "Shorten the chat when I switch to a different task", stays on its model, and that setting's Never is respected.
- "Keep going here" on a move down keeps the chat's model, and the bar shows it.
- Two chats open at once no longer count the same usage twice in the cost line.
- The check picks the effort on its own scale, low to Extra high, on Sonnet and on Opus alike, by how much thinking the request needs. Your Max effort setting is the ceiling.
- Overrides start with `+` now (`+opus`, `+sonnet`, `+high`, `+extra`): the app runs a message that starts with `!` as a terminal command, so the old ones never reached Autopilot.
- A new task can move down to Sonnet: straight away in a short chat, and after shortening in a longer one. Within one task the model stays, since a switch makes the new model re-read the whole chat.
- "That's not what I meant" no longer raises the model or effort: a correction is you explaining, so the check rates the corrected request. A report that something still does not work (an error, a crash, "still broken") is still treated as a hard bug and goes to Opus at high or Extra high. Only a command failing twice, or Claude re-editing the same spot, steps up.
- When a long chat is shortened, the summary is written as a handoff note: besides your requests, decisions and files, it now keeps what was tried and did not work, and the exact next step, so Claude picks up like a fresh chat with a good brief instead of repeating failed fixes.
- Lean code no longer tells Claude to read only a few lines or never re-read files: it reads whatever code it needs to get a change right.
- Settings shows what each message costs: the average share of your 5-hour limit per message with Autopilot on, and with it off, measured on your own account.
- Handing long jobs to a helper is now off unless you turn it on in Settings: a helper starts with no memory of your chat and its results were uneven. `/delegate` and `/team` still work when you ask for them.
- The to-do list is gone. Its tool description no longer goes into every chat, and the row under the bar now opens Settings.
- The Ponytail "Turn off" row is gone from Settings.

## 0.25.9 (2026-12-04)
- What's new in the update notice lists every version between yours and the newest, each line marked with its version. It used to stop after 8 lines, so a jump of several versions looked like it only brought the latest changes. The update itself always installed all of them.

## 0.25.8 (2026-12-04)
- The guitar is held level, so its body is no longer cut into steps, and the hands are a shade darker than the crab, so they no longer look like holes in the guitar.

## 0.25.7 (2026-12-04)
- The whole guitar shows: the hand on the neck sits behind it with two fingers on the string, and the strumming hand stays on the body, so neither hides part of the guitar.

## 0.25.6 (2026-12-04)
- The guitar is a hand-drawn pixel guitar now: a figure-eight body with a waist, the sound hole, a long neck rising to a headstock with pegs. It no longer looks like a banjo.

## 0.25.5 (2026-12-03)
- Everything around the crab is boxy again to match it, drawn in half blocks: the laptop, a real guitar, a real controller with headphones, a little screen with two pixel fighters, the rope, the balls and the music notes.

## 0.25.4 (2026-12-03)
- The open laptop leans far back again, and its screen stays off.

## 0.25.3 (2026-12-03)
- Everything around the crab is now smooth, detailed art instead of blocks: the laptop, the jump rope with red handles, shiny juggling balls, the thinking dots, and real music notes that drift up and off to the side like the sleeping Zs.

## 0.25.2 (2026-12-03)
- The crab comes alive between turns. Idle, its eyes look left, then right, then it blinks. After about 30 seconds it starts playing: a real acoustic guitar, video games with headphones (a real controller, and a little screen with two stick figures fighting), jump rope or juggling, picked at random and never the same one twice in a row. After 15 minutes idle it falls asleep, eyes shut, with Zs floating up.
- One drawing at two sizes: the full card and the minimized strip now show the exact same crab and animation, only scaled, so it looks right either way.
- While working, the crab types with one hand and keeps the other out, so both arms always show.

## 0.24.2 (2026-12-02)
- Each app keeps its own start size. A chat in the terminal starts near 20k and one in the desktop app near 75k; the mod kept only the smallest ever seen, so one terminal chat made desktop chats count as long too early and shorten when it did not pay.
- The check can no longer pick Extra high by itself, even if it answers that way. Only `!extra` runs at Extra high.
- A bare "yes", "ok" or "go ahead" keeps the last pick without asking the check again, so the reply starts about a second sooner.

## 0.24.1 (2026-12-02)
- Long chats are shortened later again, which uses less and waits less. In the desktop app every chat starts at about 70-80k tokens (the app's own tools), and a shortened chat can never go below that plus its summary. Shortening at 125k saved only ~25k a step but re-wrote the whole chat, cost a summary and held your message for 25-40 seconds. It now runs once the chat itself passes about 100k.

## 0.24.0 (2026-12-02)
- Far less High effort. A correction on Opus ("make it bigger", "the colour is still wrong", "revert that") no longer jumps to High: the check decides, and keeps look-and-feel fixes at Medium. Only a bug an earlier fix did not solve, or Claude stuck in a loop, goes to High. In the author's own chats High effort was 43% of all spend, almost all from such corrections.
- Quick questions and mechanical changes (a typo, a rename, run a command) now run at Low effort instead of being raised to Medium.
- A big but clear job (many files, a large refactor) runs at Medium, not High. Extra high is never picked by itself any more, only with `!extra`.

## 0.23.2 (2026-11-26)
- Long chats are shortened sooner in the desktop app. The chat's size now counts nearly everything Claude re-reads, so "Normal" shortens at about 125k instead of 180-240k. Each message in a long chat re-reads less.

## 0.23.1 (2026-11-17)
- The bar no longer gets cut off in a narrow chat column (a side panel open, or the VS Code sidebar). Its pieces move to a second line instead, and the Expand button stays reachable.

## 0.23.0 (2026-11-15)
- Hand-off: a long build or a bulk file job is given to a Sonnet helper that works in its own small chat. Your chat's model writes the brief, checks the result and polishes it. In a test build this cost about a quarter less than the cheapest run without it.
- Every hand-off is measured against doing the work in the chat. If the last five together cost more, hand-offs pause by themselves.
- `/delegate <job>` hands a job off by hand. Turn the feature off in Settings: "Hand long jobs to a helper with its own small chat".

## 0.22.1 (2026-11-15)
- Shortening a chat now keeps a list of every file, image and document you gave Claude, so it doesn't ask for them again.

## 0.22.0 (2026-11-10)
- Clean is now a full token check. Besides unused plugins and skills, it checks your CLAUDE.md files and what they import, memory indexes, hooks that run on every message or reply, MCP servers you don't use, your own agents and commands, and how long your chats get.
- It shows what a new chat costs you and how many chats grew past 150k tokens, then lists what it suggests changing.
- Turn off what's ticked with one press, or press Fix with Claude: Claude goes through the other suggestions with you, one at a time, and changes nothing until you say yes.

## 0.21.0 (2026-11-10)
- Plugins only when asked: other plugins' skills and agents are listed by name only, and load when you ask for them. Saves about 2,000 to 3,000 tokens in every chat on a setup with many plugins.
- Superpowers and Ponytail no longer load their long start-up text into every chat. They still work when you ask for them.
- The update notice has a What's new button that shows this list.
- Every version is now a GitHub release with a Windows installer, a Mac/Linux installer and an install file you can give to Claude, so you can install any version or go back to an older one.
- Update moves a copy that was pinned to an older version back to the latest one.

## 0.20.0 (2026-11-10)
- Lean code, built in: every chat gets a short rule that cuts tokens on code work (no unrequested extras, no reprinted files, smaller command output) without making answers shorter or the product plainer.
- The graphify map rule is added only in projects that have a map.
- Ponytail is no longer offered as an add-on. Settings can turn it off if you have it.

## 0.19.0
- Clean is fixed. Why-this-model, Shorten now, Clean and the add-on installers are in the Settings card.
- First run offers the free add-ons once, with one click each.

## 0.18.0
- /why shows why the last message got its model.
- Warnings at 80% and 95% of your 5-hour and weekly limits.
- The chat's size is shown on the bar.

## 0.17.1
- Picks the model by itself again: small chats run on Sonnet, and anything judged by its quality runs on Opus.
- The routing check runs on Sonnet, which placed 24 of 24 test messages correctly.

## 0.17.0
- Never picks a weaker model than the one you chose, so answers can't get worse. Savings come from keeping chats short.

## 0.16.2
- Long chats are shortened when a turn ends instead of in the middle of the next one.
- Both shorten sizes default to Sooner (100k).
- Fixed the start-up size estimate, which made long chats get shortened about 50k late.

## 0.16.1 (2026-10-26)
- No background behind the crab in the minimized strip.

## 0.16.0 (2026-10-26)
- Minimize the banner to one strip with the crab, model, meters and lifetime tokens.

## 0.15.0 (2026-10-26)
- Steps one level above the check's pick, plain-language settings, and a fresh-start card.

## 0.14.1 (2026-10-26)
- Simple chores run on Haiku, file searches run on Haiku, and long chats keep their model.

## 0.14.0 (2026-10-25)
- Settings card, a 150k fresh-start limit, and the update notice.
