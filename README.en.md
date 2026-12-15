# Moonflower Builds · Guide

Builds, rotations and a rotation trainer for our guild in **Where Winds Meet**.
Page: **https://anii-anko.github.io/wwm-builds/**

> [!IMPORTANT]
> ## ⌨️ First: set up your own key bindings
> **Gear icon top right → Settings → Key bindings**
>
> - Click a field and press the key or mouse button, or scroll, the way you use it in the game. Combinations like Ctrl+1 work too.
> - **You see every rotation with your own keys**, even if someone else created it.
> - Whoever creates a rotation only defines the actions (e.g. *Light Attack*, *Dodge*, *Mystic Skill 3*). Which key belongs to it is taken from the key bindings of the person currently viewing. So if you create a rotation, everyone else sees it with **their** keys.
> - This applies everywhere: build view, rotation editor, My Rotations and trainer.

## Contents
- [Sign-in](#sign-in)
- [Viewing builds](#viewing-builds)
- [Adding a build](#adding-a-build)
- [Creating rotations](#creating-rotations)
- [Rotation trainer](#rotation-trainer)
- [My Rotations](#my-rotations)
- [Lexicon](#lexicon)
- [Feedback](#feedback)
- [Settings and key bindings](#settings-and-key-bindings)
- [Other](#other)

## Sign-in
- Only members of the Moonflower Discord server can sign in.

## Viewing builds
Menu **Builds**. Filters:
- **Search**: title, author or weapon
- **Martial Path**
- **Tag** (use case, e.g. PvE/PvP)
- **Source**: *Import* (standard builds from external sources) or *Players* (added by members)

Clicking a card opens the build: weapons, Inner Ways, Mystic Skills, gear sets, stats, rotations and explanation. Each rotation has **Practice** (opens the trainer). You can **edit** or **delete** your own builds there. Other people's builds (and import builds) can only be changed by their creator or an admin, so the buttons are missing for you.

## Adding a build
On the Builds page **+ Add build**. Almost everything is a selection field.

| Section | What you enter |
|---|---|
| Basics | Title, use-case tags, patch. The author is automatically your Discord name. |
| Weapons | Main weapon and second weapon, the **Martial Path** follows from them. |
| Inner Ways | 4 slots, each *Required* or *Optional*, with an alternative when optional. |
| Mystic Skills | Up to **8 slots**, unused ones stay empty. Required/Optional like the Inner Ways. If the skill has an **Enlightenment** (from Tier 6), pick the variant below it (None / Damage or Energy / Mechanism). |
| Gear sets | Split into *Weapon / Accessory* and *Armor*, each with the 2-piece or 4-piece bonus. The bonus is shown right away. Below that the **Attunement** (last value) for Weapon/Accessory and Armor; the list only shows values that fit the chosen weapons. |
| Stats | **Priority list** of substats, most important first (↑ ↓ or drag the number). Plus “Avoid”. |
| Recommended key bindings | Optionally one of your own profiles. Others see it in the build above the rotations and can save it with **Adopt** as their own profile “Name (by author)”. Rotations still always show the viewer's own keys. |
| Rotations | See below. |
| Explanation | Free text: what matters, when to use which alternative? |

With **Save build** it becomes visible to all members.

## Creating rotations
In the build form under **Rotations** (or under *My Rotations*):
- **Click** actions in the bar at the top or **drag & drop** them into the rotation. The bar shows your own keys.
- **Hold**: for attacks, switch each step between *tap* and *hold*.
- **Sections**: a rotation can consist of several sections, e.g. *Opener*, intermediate steps and *Loop*. Per section switch between **once** and **↻ Loop** (repeated). Sections can be moved with ↑ ↓. An optional **explanation** can be added to each section; it appears in the build and in the trainer.
- The weapon each step runs with is shown on the left (start with Weapon 1, *Switch Weapon* switches).

## Rotation trainer
Menu **Trainer** or **Practice** on a rotation.
1. Choose a rotation (and a section if needed), click **Start**.
2. Press the keys in order. **A mistake restarts the rotation**, for muscle memory.
3. For *hold*, keep the key pressed for at least 0.4 seconds.

Clicks and scrolling only count inside the trainer area. It shows your flawless streak, best time, last time and restarts. If a key for an action is missing, the trainer tells you and links to the key bindings.

## My Rotations
**Private**, only you can see them.
- Enter a **Name** at the top (required), set Weapon 1 and 2, build the rotation, **Save** (Enter in the name field works too).
- If the name already exists, “(2)” is added automatically.
- In the list: **✎** renames, **Duplicate** creates a copy under a new name (“save as”).
- **Train** opens it in the trainer.
- **Copy into build …** copies it into one of your own builds.

## Lexicon
Tabs **Gear-Sets**, **Martial Art**, **Inner Ways**, **Mystic Skills**, each with search and filters.
- The **data status** (patch and check date) is shown at the top.
- Missing data is marked as “Not entered yet”.
- **Value outdated?** opens a pre-filled feedback entry when an entry is no longer correct.

## Feedback
Menu **Feedback**: report requests, bugs or wrong data.
- You can attach up to 4 **images** (PNG/JPG/WebP, 5 MB each) or paste a screenshot into the text field with Ctrl+V. Especially helpful: new icons after game updates. Only the admin sees the images.
- All entries are visible to all members. Filter by category, status and “Only mine”.
- With the **heart** (like) you show that a request matters to you. You can also sort by likes.
- The **status** (new, in progress, done) is set by the site admin.

## Settings and key bindings
Gear icon top right → **Settings**. At the top choose the tab **My key bindings**, **Others' bindings** or **Language**.
- **Default bindings**: as long as you change nothing, the game's PC default bindings apply. Changed actions are marked and can be reset one by one with ↺, or all at once with *Reset everything to default*.
- **Profiles**: create several bindings (*+ New*, *Duplicate*, *Delete*), e.g. for different builds. They are saved in your account and available on every device where you are signed in.
- **Other members' bindings**: the tab *Others' bindings* shows the saved profiles of the others (profile name + member, preview, search). *Adopt* creates a copy as your own profile, the original stays unchanged. If you already have the same bindings, it only switches to your profile. *To my profiles* takes you back to your own tab. **Note**: your own saved profiles are visible to all members as well.
- **Sharing**: *Copy bindings as code* and paste it for someone else via *Import code*.
- **Note**: Mystic Skill 5–8 are pre-bound to **Alt+1 to Alt+4**. This is **uncertain**, please check in the game and adjust if needed.
- Whether a key is held belongs to the rotation, not to the bindings.
- **Language**: English (default) or German. In German, game terms use the original German names from the game where known.

## Other
- **Light/dark**: toggle at the top right.
- **Online indicator**: the green dot with a number at the top right shows who is currently active on the site (click opens the list).
- **Patch note**: builds show which patch they were entered for, the lexicon shows its data status.

---
Technical setup for admins: [EINRICHTUNG.md](EINRICHTUNG.md)
