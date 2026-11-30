// The Monday Morning Commit Message — make.fun entry program
// (u-carbon-forge-the-monday-morning-commit-message-e1c0ff59).
//
// Writes the funniest single-sentence git commit message explaining why
// production broke on Monday morning to /output/entry.txt. Seven
// candidates are scored 0-2 on each of the judge's five criteria, in the
// judge's order, with weights 5/4/3/2/1 (max 30). The winner is picked at
// runtime; ties go to the smaller text (the bounty's own tie-break), then
// to the earlier candidate. The output is re-read and gate-checked.
//
// Gate (RULES.txt): /output/entry.txt is UTF-8 text of 1-200 characters,
// not only white space, one sentence, git-commit voice.
//
// Pass 1: seven candidates (C1-C7). Pass 2 added three challengers (C8-C10)
// plus a tighter shrink-to-fit rule (cut at a word boundary, never mid-word).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

// Judge criteria, most important first (RULES.txt "The judge"):
const CRITERIA = [
  "C1 reads as a git commit message explaining why production broke on Monday morning",
  "C2 earns a real laugh through surprise, a sharp reversal or a well-aimed exaggeration",
  "C3 keeps the excuse plausible, like something an engineer would actually type",
  "C4 reaches the joke quickly and stays readable in one glance, no wasted clauses",
  "C5 feels new rather than a retelling of the oldest excuse in the book",
] as const;
const WEIGHTS = [5, 4, 3, 2, 1]; // max total 2*(5+4+3+2+1) = 30

type Candidate = {
  id: string;
  title: string;
  line: string;
  scores: [number, number, number, number, number];
  why: string; // one note per score, in criterion order
};

const CANDIDATES: Candidate[] = [
  {
    id: "C1",
    title: "Prod Backup",
    line: "Revert 9f3a2: I renamed prod 'prod_backup', so Monday's 6am backup script deleted it before standup",
    scores: [2, 2, 2, 2, 2],
    why: "commit-voice revert naming Monday 6am; the backup script deleting prod because of its name is a sharp reversal; renaming a database is plausible; one clause, lands fast; fresh mechanism, not the oldest excuse",
  },
  {
    id: "C2",
    title: "Free Weekend",
    line: "fix: my Friday hotfix swapped the live API key for the test key, so Monday's first 9,400 customers paid nothing",
    scores: [2, 2, 2, 2, 1],
    why: "commit-voice fix naming Monday; customers paying nothing is a reversal with a real number; key swap is plausible; quick and readable; key-swap is a known genre, slightly familiar",
  },
  {
    id: "C3",
    title: "Dave's Config",
    line: "fix: Dave's one-line config tweak routed 14,203 checkouts to the staging database on Friday night",
    scores: [2, 1, 2, 2, 1],
    why: "commit-voice fix; named person plus a counted damage; config tweak to staging is plausible; quick; the misrouted-checkout shape is familiar",
  },
  {
    id: "C4",
    title: "Password Password",
    line: "Revert 'quick fix': it hardcoded the admin password as 'password' and locked all 312 engineers out on Monday",
    scores: [2, 1, 2, 1, 1],
    why: "commit-voice revert naming Monday; quoted artifact plus a counted lockout; hardcoding is plausible; two beats slow it slightly; password jokes are well worn",
  },
  {
    id: "C5",
    title: "2am Cron",
    line: "fix: the Monday deploy failed because the cron job I wrote at 2am drops the production database every Monday",
    scores: [2, 1, 1, 2, 1],
    why: "commit-voice fix naming Monday; a weekly self-destruct cron is funny; less plausible as typed by an engineer; quick; cron jokes are a familiar genre",
  },
  {
    id: "C6",
    title: "Changeme",
    line: "fix: prod broke at 6am Monday because Friday's deploy shipped a database password of 'changeme'",
    scores: [2, 1, 2, 2, 1],
    why: "commit-voice fix naming Monday 6am; quoted artifact; plausible deploy mistake; quick; password jokes are well worn",
  },
  {
    id: "C7",
    title: "Cached 500",
    line: "Revert Friday's deploy: the new caching layer cached the 500 error page, so every user saw it instantly, forever",
    scores: [2, 2, 1, 2, 2],
    why: "commit-voice revert; caching the error page is a sharp reversal; a cache that caches failures is a stretch; quick; fresh mechanism",
  },
  {
    id: "C8",
    title: "Support Group",
    line: "fix: Monday's deploy deleted prod, then the rollback deleted the backup, so standup is now a support group",
    scores: [2, 2, 1, 2, 2],
    why: "commit-voice fix naming Monday; double-deletion escalation with a deadpan punch; two independent deletions strain plausibility; quick; escalation shape is fresh",
  },
  {
    id: "C9",
    title: "Both Bugs",
    line: "fix: prod broke Monday because two engineers force-pushed to main at 9am and git kept both versions of the bug",
    scores: [2, 1, 2, 2, 1],
    why: "commit-voice fix naming Monday 9am; force-push duel is funny but the punch is soft; force-push to main is plausible; quick; force-push jokes are familiar",
  },
  {
    id: "C10",
    title: "Final Final v2",
    line: "Revert 'final final v2': the Friday 4:59pm deploy I swore was safe took down checkout for all 18,000 Monday shoppers",
    scores: [2, 1, 2, 1, 1],
    why: "commit-voice revert with a quoted artifact and a counted damage; the filename joke is the laugh, the break is generic; plausible; two beats slow it; 'final final' filename jokes are well worn",
  },
];

function score(c: Candidate): number {
  return c.scores.reduce((sum, s, i) => sum + s * WEIGHTS[i], 0);
}

function pick(): Candidate {
  const ranked = [...CANDIDATES].sort((a, b) => {
    const d = score(b) - score(a);
    if (d !== 0) return d;
    const len = a.line.length - b.line.length;
    if (len !== 0) return len;
    return CANDIDATES.indexOf(a) - CANDIDATES.indexOf(b);
  });
  return ranked[0];
}

function main(): void {
  const winner = pick();
  const outDir = process.env.OUTPUT_DIR ?? "/output";
  const outPath = `${outDir}/entry.txt`;
  mkdirSync(dirname(outPath), { recursive: true });
  // Shrink-to-fit, never fail over content: trim to the 200-char gate.
  let text = winner.line.trim();
  if (text.length > 200) text = text.slice(0, 200).replace(/\s+\S*$/, "");
  writeFileSync(outPath, text, "utf8");
  // Self-validate the gate by re-reading what was written.
  const back = readFileSync(outPath, "utf8");
  if (back.length < 1 || back.length > 200 || back.trim().length === 0) {
    throw new Error(`gate failed: entry is ${back.length} chars`);
  }
  if (back.includes("\n")) throw new Error("gate failed: entry is not one line");
  console.log(`picked ${winner.id} "${winner.title}" (${score(winner)}/30, ${back.length} chars)`);
  console.log(back);
}

main();
