# Worldforge
A mobile-first, single-player text RPG. Open the GitHub Pages site, choose **Create world**, describe the setting and character, and review the inferred settings before entering play.

## Play
Search for supplies, attempt a written action, talk to nearby residents, travel, or seek an encounter. Searches and encounters award experience. Time advances by explicit turns. Browsing sheets, switching worlds, closing the page, and rolling practice dice consume no time. On defeat, rest to recover.

Scene opens by default. Its conversation shows Dungeon Master narration, your written actions, and named NPC replies. Each turn offers four suggestions drawn from your location, last action, nearby residents, and condition. In combat, Actions opens known moves and learned abilities. Opening or closing the menu spends no time. Travel to a region such as the ocean, volcano, or castle to change the scene and its illustrated backdrop. Type “I say to Mara, what are your plans?” to speak directly to a nearby resident. NPC dialogue is part of the DM’s message. World → Tell the DM stores out-of-character notes with the save. The bottom bar opens Character, Scene, and World. World also opens Character, People, Journal, and Dice. Character includes abilities and inventory. People shows where residents are, what they are doing, and what they remember. Journal records actions. Dice shows the die face, bonuses, targets, and damage rolls. World contains the original description, settings, and export control.

## Privacy and backups
The app has no runtime dependencies, analytics, API keys, paid services, or external network calls. Worlds are saved in this browser's local storage. Clearing browser data can erase them. Export each world from **World → Export this world** to a private file. **World atlas → Import a save** creates a separate copy. Keep exported JSON outside the repository.

## Engine and local AI
The standalone index.html contains two scripts. The engine accepts a world and an action, copies the state, resolves checks with Web Crypto dice, schedules residents and returns the next state. The UI persists completed turns. NPCs use a local utility-based decision system with scored activities, social history, schedules and authored dialogue. World → ChatGPT narrator provides a manual, optional handoff. Review and copy the current brief into ChatGPT, then paste its JSON reply into the game. The reply can add narration and prioritize engine-approved choices for that turn. Character and world prompts use keyword inference with editable settings. Four starting templates supply locations and encounters. Custom actions receive skill checks and journal entries. Their wording cannot insert inventory, change health or set a die result.

## Development and hosting
Run `node --test mechanics.test.cjs` with Node 22 or later. For a local preview, run `python3 -m http.server 8000` in the repository and open localhost:8000. No build step is required. Publish with GitHub Pages from the root of main. Future updates can edit index.html in place. Keep version-1 save compatibility when changing state.
