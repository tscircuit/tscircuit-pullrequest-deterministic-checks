import type { Check } from "../types"
import { runCommand } from "../utils/run-command"

const checkId = "pr/no-stacked-pr"
const checkedRepos = new Set(["tscircuit/props", "tscircuit/circuit-json"])

export const noStackedPrCheck: Check = {
  checkId,
  group: "pr",
  async run({ source }) {
    const pr = source.pr
    if (!pr?.baseRefName) return []
    const repo = pr.repoFullName.toLowerCase()
    if (!checkedRepos.has(repo) || pr.baseRefName === "main") return []

    // A non-main base alone is not proof of a stack. The open parent must
    // actually use this repository's base branch as its own head.
    const output = await runCommand([
      "gh",
      "api",
      `repos/${repo}/pulls`,
      "--method",
      "GET",
      "--paginate",
      "-f",
      "state=open",
      "-f",
      `head=tscircuit:${pr.baseRefName}`,
      "--jq",
      ".[] | [.html_url, .head.repo.full_name, .head.ref] | @tsv",
    ])
    for (const line of output.split("\n")) {
      const [parentUrl, headRepo, headRef] = line.split("\t")
      if (
        !parentUrl ||
        parentUrl === pr.url ||
        headRepo?.toLowerCase() !== repo ||
        headRef !== pr.baseRefName
      ) {
        continue
      }
      return [
        {
          checkId,
          level: "error",
          message: `This PR targets ${pr.baseRefName}, the head branch of open PR ${parentUrl}. Stacked PRs are not allowed in ${repo}. Land the parent first, then retarget this PR to main.`,
        },
      ]
    }
    return []
  },
}
