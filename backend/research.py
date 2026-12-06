import os
import re

import httpx

GITHUB_API = "https://api.github.com"
OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions"

REPO_RE = re.compile(r"^github\.com/([\w.-]+)/([\w.-]+?)(\.git)?/?$")
SHORT_RE = re.compile(r"^([\w.-]+)/([\w.-]+)$")

DEFAULT_TASK = "Summarize the latest GitHub release."


class GitHubError(Exception):
    pass


class NoReleasesError(Exception):
    pass


class AIError(Exception):
    pass


def parse_repo(url_or_slug: str):
    value = (url_or_slug or "").strip()
    value = re.sub(r"^https?://", "", value, flags=re.I)
    value = re.sub(r"^(www\.)?github\.com/", "", value, flags=re.I).strip("/")
    if "/" not in value:
        raise GitHubError("Enter a valid public GitHub repository URL, e.g. github.com/owner/repo")
    owner, _, rest = value.partition("/")
    repo = rest.split("/")[0]
    if repo.endswith(".git"):
        repo = repo[:-4]
    if not re.match(r"^[A-Za-z0-9-]+$", owner):
        raise GitHubError("Enter a valid public GitHub repository URL, e.g. github.com/owner/repo")
    if not re.match(r"^[A-Za-z0-9._-]+$", repo or ""):
        raise GitHubError("Enter a valid public GitHub repository URL, e.g. github.com/owner/repo")
    return owner, repo


def _gh_headers():
    headers = {"Accept": "application/vnd.github+json", "User-Agent": "postbox-agent-demo"}
    token = os.environ.get("GITHUB_TOKEN")
    if token:
        headers["Authorization"] = f"Bearer {token}"
    return headers


def fetch_latest_release(owner: str, repo: str) -> dict:
    with httpx.Client(timeout=20) as client:
        resp = client.get(f"{GITHUB_API}/repos/{owner}/{repo}", headers=_gh_headers())
        if resp.status_code == 404:
            raise GitHubError(f"Repository {owner}/{repo} not found or not public")
        resp.raise_for_status()
        resp = client.get(
            f"{GITHUB_API}/repos/{owner}/{repo}/releases/latest", headers=_gh_headers()
        )
        if resp.status_code == 404:
            raise NoReleasesError(f"{owner}/{repo} has no published GitHub releases")
        if resp.status_code in (403, 429):
            raise GitHubError("GitHub API rate limit reached, try again shortly")
        resp.raise_for_status()
    release = resp.json()
    return {
        "tag": release.get("tag_name"),
        "name": release.get("name") or release.get("tag_name"),
        "published_at": release.get("published_at"),
        "url": release.get("html_url"),
        "body": release.get("body") or "",
        "author": (release.get("author") or {}).get("login"),
    }


def summarize_release(owner: str, repo: str, release: dict) -> dict:
    api_key = os.environ.get("OPENROUTER_API_KEY")
    if not api_key:
        raise AIError(
            "AI research provider is not configured. Add an OpenRouter API key to enable research."
        )
    model = os.environ.get("OPENROUTER_MODEL", "openai/gpt-4o-mini")
    notes = (release.get("body") or "").strip()
    if not notes:
        notes = f"Release {release.get('tag')} of {owner}/{repo} (no detailed release notes provided)."
    if len(notes) > 60000:
        notes = notes[:60000]
    prompt = (
        f"Summarize the latest GitHub release of the repository {owner}/{repo} "
        f"(release {release.get('tag')}) for a developer audience.\n\n"
        "Return concise markdown with these sections:\n"
        "## Highlights\n## Notable changes\n## Fixes & improvements\n\n"
        "Do not invent details. If a section has no evidence in the notes, write 'None noted.'\n\n"
        f"Release notes:\n{notes}"
    )
    payload = {
        "model": model,
        "messages": [
            {"role": "system", "content": "You accurately summarize GitHub release notes."},
            {"role": "user", "content": prompt},
        ],
        "temperature": 0.2,
        "max_tokens": 900,
        "stream": False,
    }
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
        "HTTP-Referer": os.environ.get("OPENROUTER_SITE_URL", "https://postbox.demo"),
        "X-Title": "Postbox agent research",
    }
    with httpx.Client(timeout=90) as client:
        try:
            resp = client.post(OPENROUTER_URL, json=payload, headers=headers)
        except httpx.HTTPError as exc:
            raise AIError(f"AI provider unreachable: {exc}") from exc
    if resp.status_code in (401, 403):
        raise AIError("AI provider rejected the API key (check OPENROUTER_API_KEY)")
    if resp.status_code == 429:
        raise AIError("AI provider rate limit reached, retry shortly")
    if resp.status_code >= 400:
        raise AIError(f"AI provider returned HTTP {resp.status_code}")
    data = resp.json()
    try:
        content = data["choices"][0]["message"]["content"]
    except (KeyError, IndexError, TypeError) as exc:
        raise AIError("AI provider returned an unexpected response") from exc
    return {"summary_markdown": content, "model": data.get("model", model)}
