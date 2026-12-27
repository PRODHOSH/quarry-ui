// A first look at a pull request: is there enough here for a person to review it?
// It adds labels and keeps one friendly comment up to date. The code itself is checked by the CI workflow.
const MARK = "<!-- quarry:first-look -->";

const LABELS = {
  component: ["d97706", "A component, background or loader", /^registry\/(quarry|demos)\//],
  template: ["7c3aed", "A whole website or app", /^registry\/templates\//],
  documentation: ["0075ca", "Improvements or additions to documentation", /\.md$|^lib\/docs\.ts$|^app\/docs\//],
  site: ["0e7490", "The Quarry website itself", /^(app|components|lib)\//],
  automation: ["57606a", "Checks, scripts and workflows", /^(\.github|scripts)\//],
};

const safe = (path) => path.replace(/[`\n\r]/g, "");

/** What the person wrote, without our hints, headings and checkboxes. */
function written(body, heading) {
  const text = (body ?? "").replace(/<!--[\s\S]*?-->/g, "");
  if (!heading) return text.replace(/^#+ .*$/gm, "").replace(/^\s*- \[[ x]\].*$/gim, "").trim();
  const from = text.search(new RegExp(`^#+ ${heading}`, "im"));
  if (from < 0) return "";
  return text.slice(from).replace(/^.*\n?/, "").split(/^#+ /m)[0].trim();
}

function look({ body, files }) {
  const must = [];
  const nice = [];
  const names = files.map((f) => f.filename);
  const has = (path) => names.includes(path);
  const fresh = files.filter((f) => f.status === "added" && /^registry\/quarry\/[^/]+\.tsx$/.test(f.filename)).map((f) => f.filename.split("/").pop().replace(".tsx", ""));

  if (written(body).length < 25) must.push("**Tell us what changed and why.** Two sentences are plenty.");

  const visual = files.some((f) => f.status !== "removed" && /^(registry\/(quarry|demos|templates)|components|app)\/.*\.(tsx|css)$/.test(f.filename));
  const shown = /!\[|<img|<video|user-attachments|\.(mp4|mov|webm|gif)\b/i.test(body ?? "") || /nothing visual/i.test(written(body, "See it"));
  if (visual && !shown) must.push("**Show it.** Drag a short screen recording or a screenshot into the description. If nothing looks different, write \"Nothing visual\" under **See it**.");

  const secret = names.filter((n) => /(^|\/)\.env(?!\.example$)/.test(n) || /\.(pem|key|p12)$/.test(n));
  if (secret.length) must.push(`**Take out ${secret.map((n) => `\`${safe(n)}\``).join(", ")}.** It looks private. If it held a real key, please replace that key too, because it was public for a moment.`);

  for (const name of fresh.map(safe)) {
    const missing = [
      ["registry.json", "its entry in `registry.json`"],
      ["lib/kinds.ts", "its kind in `lib/kinds.ts`"],
      [`registry/demos/${name}.tsx`, `a preview in \`registry/demos/${name}.tsx\``],
      [`public/thumbs/${name}.webp`, `a picture in \`public/thumbs/${name}.webp\``],
      [`public/r/${name}.json`, "the install file, from `npm run registry:build`"],
    ].filter(([path]) => !has(path) && !(path === "lib/kinds.ts" && /-loader$/.test(name)));
    if (missing.length) must.push(`**\`${name}\` still needs:**\n${missing.map(([, words]) => `  - ${words}`).join("\n")}`);
    if (!has(`public/clips/${name}.mp4`)) nice.push(`\`${name}\` has no film for its card. If you can't record one, say so and we will.`);
  }
  if (fresh.length > 1) nice.push(`There are ${fresh.length} new pieces here. One per pull request is easier to review and quicker to merge.`);
  if (has("package.json")) nice.push("`package.json` changed. If you added a package, tell us why it is worth it.");
  if (names.length > 60 && !fresh.length) nice.push(`This touches ${names.length} files. If part of it can stand alone, it will get reviewed sooner on its own.`);

  const labels = Object.entries(LABELS).filter(([name, [, , test]]) => names.some((n) => test.test(n)) && !(name === "site" && fresh.length)).map(([name]) => name);
  return { must, nice, labels };
}

function comment({ must, nice }, author, first) {
  const hello = first ? `Hi @${author}, and thank you. This is your first pull request here, which is a big deal to us.` : `Thanks, @${author}.`;
  const lines = [MARK, hello, ""];
  if (must.length) lines.push("Before a person reviews this, it needs:", "", ...must.map((t) => `- ${t}`), "", "Edit the description or push again and this comment updates itself.");
  else lines.push("Everything a reviewer needs is here. A person will look at it next, usually within a few days.");
  if (nice.length) lines.push("", "Worth a thought, but it won't hold you up:", "", ...nice.map((t) => `- ${t}`));
  lines.push("", "<sub>Stuck on something? Ask right here. [The guide](https://github.com/PRODHOSH/quarry-ui/blob/main/CONTRIBUTING.md) has the details.</sub>");
  return lines.join("\n");
}

module.exports = async ({ github, context, core }) => {
  const pull = context.payload.pull_request;
  const { owner, repo } = context.repo;
  const issue = { owner, repo, issue_number: pull.number };
  const files = await github.paginate(github.rest.pulls.listFiles, { owner, repo, pull_number: pull.number, per_page: 100 });
  const result = look({ body: pull.body, files });

  for (const name of result.labels) {
    const [color, description] = LABELS[name];
    await github.rest.issues.createLabel({ owner, repo, name, color, description }).catch((e) => {
      if (e.status !== 422) throw e; // 422: it is already there
    });
  }
  if (result.labels.length) await github.rest.issues.addLabels({ ...issue, labels: result.labels });

  // The owner knows the way, so they only get the labels.
  if (pull.author_association === "OWNER") return;

  const body = comment(result, pull.user.login, ["FIRST_TIMER", "FIRST_TIME_CONTRIBUTOR", "NONE"].includes(pull.author_association));
  const comments = await github.paginate(github.rest.issues.listComments, { ...issue, per_page: 100 });
  const ours = comments.find((c) => c.user?.type === "Bot" && c.body?.startsWith(MARK));
  if (!ours) await github.rest.issues.createComment({ ...issue, body });
  else if (ours.body !== body) await github.rest.issues.updateComment({ owner, repo, comment_id: ours.id, body });

  if (result.must.length) core.setFailed(`${result.must.length === 1 ? "One thing is" : `${result.must.length} things are`} missing. See the comment on the pull request.`);
};
module.exports.look = look;
module.exports.comment = comment;
