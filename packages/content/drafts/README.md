# AI drafts, not reviewed

Machine drafts of suttas in plain English, written from the Pāli by `scripts/draft-suttas.ts`. No person has checked them. Nothing on the site or in the app loads this folder.

One file per sutta, in SuttaCentral's folder layout. Each has `status: "AI draft, not reviewed"` and `passages`, where every passage gives our English (`en`) beside its Pāli and Bhikkhu Sujato's English, with the segment ids it covers (`from`, `to`). `category` and `tags` come from the fixed lists in `scripts/drafts/tags.json`. `check` lists what the second pass corrected and what it left for a human to decide.

The Pāli and Sujato's English are from [suttacentral/bilara-data](https://github.com/suttacentral/bilara-data), both CC0.

The talks already on the site are tagged in `packages/content/sutta-tags.json`.
