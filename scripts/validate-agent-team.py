"""Vérifie le contrat de l'équipe Codex, sans dépendance ni connexion réseau."""
from pathlib import Path
import re
import tomllib

ROOT = Path(__file__).resolve().parents[1]
ROLES = {
    "tech_lead": "team-orchestration",
    "ux_designer": "ux-design",
    "frontend_engineer": "frontend-quality",
    "backend_engineer": "backend-safety",
    "qa_engineer": "qa-validation",
    "code_reviewer": "independent-review",
    "devops_engineer": "release-gate",
}


def require(condition, message):
    if not condition:
        raise SystemExit(message)


def load(path):
    with path.open("rb") as f:
        return tomllib.load(f)


config = load(ROOT / ".codex/config.toml")
require(config["agents"]["enabled"] is True, "Agents must be enabled")
require(1 <= config["agents"]["max_concurrent_threads_per_session"] <= 4, "Concurrency limit")
mcp = config["mcp_servers"]
require(set(mcp) == {"openaiDeveloperDocs", "penpot", "openpencil", "playwright"}, "Unexpected MCP registry")
require(mcp["openaiDeveloperDocs"]["url"] == "https://developers.openai.com/mcp", "Unexpected documentation server")
require(mcp["openaiDeveloperDocs"]["enabled"] is True, "Documentation server disabled")
for name in ("penpot", "openpencil", "playwright"):
    require(mcp[name]["enabled"] is False and mcp[name]["required"] is False, f"{name} must be opt-in")
require(mcp["penpot"]["url"] == "https://design.penpot.app/mcp/stream", "Penpot OAuth endpoint")
for name, package in (("openpencil", "@open-pencil/mcp"), ("playwright", "@playwright/mcp")):
    require(mcp[name]["command"] == "npx", f"{name} command")
    require(any(re.fullmatch(re.escape(package) + r"@\d+\.\d+\.\d+", arg) for arg in mcp[name]["args"]), f"{name} package is not pinned")
require("--isolated" in mcp["playwright"]["args"], "Playwright must use an isolated context")
require("--allow-unrestricted-file-access" not in mcp["playwright"]["args"], "Unsafe Playwright file access")
guide = (ROOT / "AGENTS.md").read_text(encoding="utf-8")
roles = {}
for path in sorted((ROOT / ".codex/agents").glob("*.toml")):
    agent = load(path)
    name = agent["name"]
    require(name in ROLES and name not in roles, f"Unexpected or duplicate role: {name}")
    require(path.stem.replace("-", "_") == name, f"Name mismatch: {path}")
    require(set(agent) == {"name", "description", "developer_instructions"}, f"Unsupported or unsafe keys in {path}")
    require(bool(agent["description"].strip()), f"Missing description: {path}")
    skill_name = ROLES[name]
    require(skill_name in agent["developer_instructions"], f"Missing skill for {name}")
    require(name in guide and skill_name in guide, f"Missing workflow mapping for {name}")
    skill = (ROOT / ".agents/skills" / skill_name / "SKILL.md").read_text(encoding="utf-8")
    fields = skill.split("---", 2)
    require(len(fields) == 3 and fields[0] == "", f"Missing skill frontmatter: {skill_name}")
    require(re.search(rf"(?m)^name: {re.escape(skill_name)}$", fields[1]), f"Skill name mismatch: {skill_name}")
    require(re.search(r'(?m)^description: ".+"$', fields[1]), f"Skill description absent: {skill_name}")
    require(bool(fields[2].strip()), f"Empty skill {skill_name}")
    roles[name] = True
require(set(roles) == set(ROLES), "Incomplete role list")
require(set(p.parent.name for p in (ROOT / ".agents/skills").glob("*/SKILL.md")) == set(ROLES.values()), "Unexpected or missing skill")
print(f"OK: {len(roles)} agents, {len(ROLES)} skills, {len(mcp)} MCP (3 opt-in), no network call")
