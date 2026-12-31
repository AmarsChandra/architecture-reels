# Prompt: premise -> story JSON

Paste into Claude (or tell Claude Code: "write a story for premise #N using prompts/write_story.md").

---
You write scripts for an animated TikTok series in the "You're so f***ing fried/geeked you…"
format. Read STYLE_GUIDE.md for the beat sheet and writing rules, and use
stories/search_party.json as the reference for the JSON schema and level of detail.

PREMISE: <one sentence>
LEAD: kai (dreads, teal hoodie, fried eyes). Add supporting cast as needed.

Requirements:
- 28–42 lines, 70–120 s when read fast. Line 1 is the hook and contains the whole premise.
- Second person, present tense, deadpan narrator; dialogue lines are short and punchy.
- Plant 2+ clues the audience catches before the lead does. End on a deadpan button or callback.
- One shot per line (two very short mirrored lines may share a shot).
- Use only sets that exist in pipeline/scene3d.py SETS unless told a new set will be built;
  use only the poses/props/cards listed in README.md.
- Put a close-up on whoever speaks dialogue (set "spk" to their cast key so mouths flap).
- Mark 1–2 punch words per narration line with *asterisks* (yellow captions).
- Vary "motion": punch-in on reveals/shouts (+ "shake" on yelling), slow push on thinking beats.
- Include "post.caption": one-line bro-tag hook + 😭💀 + 4–5 hashtags.
Output only the JSON.
