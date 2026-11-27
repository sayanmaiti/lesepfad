# Lesepfad

German reading practice from A1 to the telc B1 Lesen section. The interface is in English; all stories, questions and word tags are in German.

## Run it on your computer

1. Install Node.js 20 or newer from https://nodejs.org (the LTS version).
2. Unzip the project, open a terminal in the folder and run:

```bash
npm install
npm run dev
```

3. Open http://localhost:5173.

## Put it online with Vercel

1. Create a free account at https://github.com and a new **private** repository called `lesepfad`.
2. In the project folder, run:

```bash
git init
git add .
git commit -m "First version of Lesepfad"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/lesepfad.git
git push -u origin main
```

3. Sign in at https://vercel.com with your GitHub account.
4. Click **Add New → Project**, choose the `lesepfad` repository and click **Import**.
5. Vercel detects Vite automatically (build command `npm run build`, output folder `dist`). Click **Deploy**.
6. After about a minute you get a link like `lesepfad.vercel.app`. Open it on your phone and use **Add to Home Screen**.

From then on, every `git push` to `main` updates the live site automatically.

## Add stories

Stories live in `src/content/`:

| File | What goes in it |
| --- | --- |
| `a1.json`, `a2.json`, `b1.json` | Reading lessons for each level |
| `exam-teil1.json` | telc B1 Teil 1 sets (5 texts, 10 headlines) |

A lesson looks like this:

```json
{
  "id": "a1-einkaufen-2",
  "level": "A1",
  "unit": "Einkaufen",
  "title": "Im Supermarkt",
  "genre": "Alltag",
  "minutes": 2,
  "paragraphs": ["Erster Absatz …", "Zweiter Absatz …"],
  "glossary": [
    { "match": "Kasse", "lemma": "die Kasse", "pos": "Nomen · f", "en": "till" }
  ],
  "questions": [
    { "type": "rf", "text": "Aussage …", "answer": true, "why": "Zitat aus dem Text" },
    { "type": "mc", "text": "Frage …", "options": ["a", "b", "c"], "answer": 0, "why": "…" }
  ]
}
```

- `id` must be unique.
- Lessons with the same `unit` are grouped together, in file order.
- `match` must be written exactly as it appears in the text; that word is then underlined and translated.
- `rf` = richtig/falsch, `mc` = multiple choice (`answer` is the index, starting at 0).

## How progress works

- A lesson counts as passed at 60%.
- A level unlocks when 80% of the previous level's lessons are passed. The **Unlock all levels** switch on the Path tab skips this for testing.
- Progress and saved words are stored in your browser (localStorage). They stay on that device and browser only; clearing site data deletes them. Use **Export CSV** on the Words tab to keep a copy.

## Later: going public

Before releasing it publicly, add user accounts and cloud sync (for example Supabase or Firebase) so words and progress follow the user across devices. `src/store.ts` is the only file that reads and writes saved data, so that change stays in one place. Make sure every text in the content folder is your own or properly licensed.
