#!/usr/bin/env python3
"""Plan or schedule existing repository videos without cloning video history."""
from __future__ import annotations

import argparse
import base64
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import re
import sys
import tempfile
from datetime import datetime, timedelta, timezone
from urllib.error import HTTPError
from urllib.parse import quote
from urllib.request import Request, urlopen
from zoneinfo import ZoneInfo

UTC = timezone.utc
SCOPES = ["https://www.googleapis.com/auth/youtube.upload",
          "https://www.googleapis.com/auth/youtube.readonly"]
UNCERTAIN = {"uploading", "uploaded", "needs_attention"}


class PublishingError(Exception):
    pass


class UploadLimitError(PublishingError):
    """YouTube rejected a new session before accepting any video bytes."""
    pass


def rejected_upload_limit(error, session_uri):
    if session_uri is not None or error.resp.status != 400:
        return False
    try:
        reasons = {e.get("reason") for e in json.loads(error.content)
                   .get("error", {}).get("errors", [])}
    except (ValueError, TypeError, AttributeError):
        return False
    return reasons == {"uploadLimitExceeded"}


class GitHubError(PublishingError):
    def __init__(self, status):
        super().__init__(f"GitHub request failed (HTTP {status}); no credentials logged.")
        self.status = status


def stamp(value):
    return value.astimezone(UTC).isoformat().replace("+00:00", "Z")


def parse_time(value):
    result = datetime.fromisoformat(value.replace("Z", "+00:00"))
    if result.tzinfo is None:
        raise PublishingError("Times must include a UTC offset or Z.")
    return result


def validate_slots(slots):
    if not slots or len(slots) != len(set(slots)):
        raise PublishingError("Daily slots must be nonempty and unique.")
    for slot in slots:
        if not re.fullmatch(r"(?:[01]\d|2[0-3]):[0-5]\d", slot):
            raise PublishingError("Daily slots must use HH:MM, in local time.")


def validate_config(config):
    ZoneInfo(config["timezone"])
    if not re.fullmatch(r"[\w.-]+/[\w.-]+", config["repository"]):
        raise PublishingError("Invalid repository name.")
    validate_slots(config["daily_slots"])
    if not 1 <= config["horizon_days"] <= 14:
        raise PublishingError("horizon_days must be between 1 and 14.")
    if not 1 <= config["max_uploads_per_run"] <= 100:
        raise PublishingError("max_uploads_per_run must be between 1 and 100.")
    if not 1 <= config.get("max_uploads_per_channel_per_24h", 100) <= 100:
        raise PublishingError("max_uploads_per_channel_per_24h must be between 1 and 100.")
    prefixes = []
    ids = set()
    for name, channel in config["channels"].items():
        if "daily_slots" in channel:
            validate_slots(channel["daily_slots"])
        if "source_ref" in channel and (not isinstance(channel["source_ref"], str)
                                        or not channel["source_ref"].strip()):
            raise PublishingError(f"{name}: source_ref must name a branch, tag, or commit.")
        if channel.get("video_layout", "recursive") not in {"recursive", "episode"}:
            raise PublishingError(f"{name}: video_layout must be recursive or episode.")
        if type(channel.get("require_caption", False)) is not bool:
            raise PublishingError(f"{name}: require_caption must be true or false.")
        if channel.get("title_source", "caption") not in {"caption", "building", "track"}:
            raise PublishingError(f"{name}: title_source must be caption, building, or track.")
        prefix = channel["video_prefix"]
        if prefix.startswith("/") or ".." in PurePosixPath(prefix).parts or not prefix.endswith("/"):
            raise PublishingError(f"{name}: invalid video_prefix.")
        if any(prefix.startswith(p) or p.startswith(prefix) for p in prefixes):
            raise PublishingError("Channel video prefixes must not overlap.")
        prefixes.append(prefix)
        if type(channel["enabled"]) is not bool:
            raise PublishingError(f"{name}: enabled must be true or false.")
        if channel["enabled"]:
            cid = channel.get("channel_id", "")
            if not re.fullmatch(r"UC[A-Za-z0-9_-]{22}", cid):
                raise PublishingError(f"{name}: enter the actual YouTube channel ID before enabling.")
            if cid in ids:
                raise PublishingError("Two folders must not target the same channel.")
            ids.add(cid)
            if type(channel.get("made_for_kids")) is not bool:
                raise PublishingError(f"{name}: explicitly set made_for_kids to true or false.")


class GitHub:
    def __init__(self, repository, token=None):
        self.repository = repository
        self.token = token

    def request(self, path, method="GET", data=None):
        headers = {"Accept": "application/vnd.github+json", "User-Agent": "repository-youtube-publisher",
                   "X-GitHub-Api-Version": "2022-11-28"}
        if self.token:
            headers["Authorization"] = f"Bearer {self.token}"
        body = None if data is None else json.dumps(data).encode()
        if body is not None:
            headers["Content-Type"] = "application/json"
        request = Request(f"https://api.github.com/repos/{self.repository}/{path}",
                          data=body, headers=headers, method=method)
        try:
            with urlopen(request, timeout=90) as response:
                return json.load(response)
        except HTTPError as exc:
            raise GitHubError(exc.code) from None

    def inventory(self, ref):
        commit = self.request("commits/" + quote(ref, safe=""))
        sha = commit["sha"]
        tree = self.request("git/trees/" + commit["commit"]["tree"]["sha"] + "?recursive=1")
        if tree.get("truncated"):
            raise PublishingError("GitHub truncated the inventory; refusing a partial queue.")
        return sha, {item["path"]: item for item in tree["tree"] if item["type"] == "blob"}

    def raw_url(self, commit, path):
        return f"https://raw.githubusercontent.com/{self.repository}/{quote(commit, safe='')}/{quote(path, safe='/')}"

    def text(self, commit, path):
        # This repository is public. Do not forward authentication to media hosts.
        with urlopen(self.raw_url(commit, path), timeout=90) as response:
            return response.read(100_001).decode("utf-8")

    def download(self, commit, item, destination):
        size = item["size"]
        digest = hashlib.sha1(f"blob {size}\0".encode())
        downloaded = 0
        with urlopen(self.raw_url(commit, item["path"]), timeout=120) as response, open(destination, "wb") as out:
            while chunk := response.read(1024 * 1024):
                downloaded += len(chunk)
                if downloaded > size:
                    raise PublishingError("Downloaded video exceeds the pinned file size.")
                digest.update(chunk)
                out.write(chunk)
        if downloaded != size or digest.hexdigest() != item["sha"]:
            raise PublishingError("Video does not match the pinned repository version.")


class Ledger:
    """Persist intent BEFORE uploading, so interrupted runs never blindly re-upload."""
    def __init__(self, github, branch):
        self.github, self.branch = github, branch
        self.file_sha = None
        self.exists = False
        self.data = {"version": 1, "records": {}}
        try:
            github.request("git/ref/heads/" + quote(branch, safe=""))
        except GitHubError as exc:
            if exc.status == 404:
                return
            raise
        self.exists = True
        # A missing ledger in an existing branch is an error, not an empty queue.
        item = github.request("contents/publishing-state.json?ref=" + quote(branch, safe=""))
        self.file_sha = item["sha"]
        self.data = json.loads(base64.b64decode(item["content"]))
        if self.data.get("version") != 1 or not isinstance(self.data.get("records"), dict):
            raise PublishingError("Unrecognized publishing ledger; refusing to upload.")

    @property
    def records(self):
        return self.data["records"]

    def save(self):
        content = json.dumps(self.data, indent=2, sort_keys=True) + "\n"
        if not self.exists:
            tree = self.github.request("git/trees", "POST", {"tree": [
                {"path": "publishing-state.json", "mode": "100644", "type": "blob", "content": content}]})
            commit = self.github.request("git/commits", "POST", {
                "message": "Initialize YouTube publishing state", "tree": tree["sha"], "parents": []})
            self.github.request("git/refs", "POST", {
                "ref": "refs/heads/" + self.branch, "sha": commit["sha"]})
            self.exists = True
            item = self.github.request("contents/publishing-state.json?ref=" + quote(self.branch, safe=""))
            self.file_sha = item["sha"]
        else:
            result = self.github.request("contents/publishing-state.json", "PUT", {
                "message": "Update YouTube publishing state", "branch": self.branch,
                "sha": self.file_sha, "content": base64.b64encode(content.encode()).decode()})
            self.file_sha = result["content"]["sha"]


def load_channel_sources(config, github):
    """Pin each explicitly configured channel branch once per run."""
    snapshots, sources = {}, {}
    for name, channel in config["channels"].items():
        ref = channel.get("source_ref")
        if not ref:
            continue
        if ref not in snapshots:
            snapshots[ref] = github.inventory(ref)
        commit, inventory = snapshots[ref]
        sources[name] = {"ref": ref, "commit": commit, "inventory": inventory}
    return sources


def caption_paths(channel, path):
    paths = [str(path.with_suffix(".caption.txt"))]
    if channel.get("caption_fallback_prefix"):
        paths.append(channel["caption_fallback_prefix"] + path.stem + ".caption.txt")
    return paths


def eligible_videos(channel, inventory):
    candidates, skipped = [], []
    section = channel["video_prefix"].split("/", 1)[0] + "/videos/"
    sound_stems = {PurePosixPath(path).name.removesuffix(".sound.txt")
                   for path in inventory if path.startswith(section) and path.endswith(".sound.txt")}
    for path, item in sorted(inventory.items()):
        if not path.startswith(channel["video_prefix"]) or not path.lower().endswith(".mp4"):
            continue
        if channel.get("video_layout") == "episode":
            relative = PurePosixPath(path[len(channel["video_prefix"]):])
            if len(relative.parts) != 2 or relative.stem != relative.parts[0]:
                skipped.append({"path": path, "reason": "not_final_episode"})
                continue
        if channel.get("require_caption") and not any(
                p in inventory for p in caption_paths(channel, PurePosixPath(path))):
            skipped.append({"path": path, "reason": "missing_caption"})
            continue
        stem = PurePosixPath(path).stem
        # A .sound.txt marks a guide-track video requiring a platform sound.
        # Check all variants, including classic/road, before queueing the stem.
        if stem in sound_stems:
            skipped.append({"path": path, "reason": "requires_platform_sound"})
            continue
        candidates.append(item)
    return candidates, skipped


def plan(config, inventory, records, now, sources=None):
    validate_config(config)
    tz = ZoneInfo(config["timezone"])
    first_day = now.astimezone(tz).date() + timedelta(days=1)
    planned, summaries, skipped = [], {}, []
    for name, channel in config["channels"].items():
        source = (sources or {}).get(name)
        if channel.get("source_ref") and not source:
            raise PublishingError(f"{name}: its configured source branch has not been loaded.")
        channel_inventory = source["inventory"] if source else inventory
        previous = [r for r in records.values() if r["channel"] == name]
        if channel["enabled"] and any(r.get("channel_id") != channel["channel_id"] for r in previous):
            raise PublishingError(f"{name}: channel ID changed after previous uploads; review the ledger first.")
        blocked = [r for r in previous if r["status"] in UNCERTAIN]
        candidates, omissions = eligible_videos(channel, channel_inventory)
        skipped.extend(omissions)
        used_paths = {r["path"] for r in previous}
        used_blobs = {r.get("blob_sha") for r in previous}
        remaining = [v for v in candidates if v["path"] not in used_paths and v["sha"] not in used_blobs]
        # A renamed duplicate in the same queue should also be scheduled just once.
        unique = {}
        for video in remaining:
            unique.setdefault(video["sha"], video)
        remaining = list(unique.values())
        occupied = {stamp(parse_time(r["publish_at"])) for r in previous if r.get("publish_at")}
        summaries[name] = {"enabled": channel["enabled"], "eligible": len(candidates),
                           "remaining": len(remaining), "blocked": bool(blocked),
                           "daily_slots": channel.get("daily_slots", config["daily_slots"]),
                           "source_ref": channel.get("source_ref", config["source_ref"])}
        if blocked:
            continue
        queue = iter(remaining)
        for day_offset in range(config["horizon_days"]):
            day = first_day + timedelta(days=day_offset)
            for slot in sorted(channel.get("daily_slots", config["daily_slots"])):
                hour, minute = map(int, slot.split(":"))
                local = datetime(day.year, day.month, day.day, hour, minute, tzinfo=tz)
                when = stamp(local)
                if when in occupied:
                    continue
                video = next(queue, None)
                if video is None:
                    break
                planned.append({"key": name + ":" + video["path"], "channel": name,
                                "channel_id": channel["channel_id"], "path": video["path"],
                                "blob_sha": video["sha"], "size": video["size"], "publish_at": when,
                                "local_time": local.isoformat(), "enabled": channel["enabled"]})
                if source:
                    planned[-1].update(source_ref=source["ref"], source_commit=source["commit"])
    planned.sort(key=lambda row: (row["publish_at"], row["channel"]))
    return {"generated_at": stamp(now), "timezone": config["timezone"], "channels": summaries,
            "posts": planned, "skipped": skipped}


def building_title(github, commit, path, channel, inventory):
    name = channel.get("building_title_overrides", {}).get(path.stem)
    if name is None:
        facts_path = str(PurePosixPath(path.parts[0]) / "buildings" / path.stem / "facts.json")
        if facts_path not in inventory:
            raise PublishingError(f"{path}: building metadata is missing; cannot choose a building-name title.")
        name = json.loads(github.text(commit, facts_path)).get("building")
    if not isinstance(name, str) or not name.strip():
        raise PublishingError(f"{path}: building name is missing.")
    # Keep the main name, omitting parenthetical aliases and editorial notes.
    title = " ".join(name.split(" (", 1)[0].split())
    if not title or len(title) > 100 or "<" in title or ">" in title:
        raise PublishingError(f"{path}: set a concise building_title_overrides entry for this name.")
    return title


def track_title(github, commit, path, inventory):
    track_path = str(PurePosixPath(path.parts[0]) / "tool" / "tracks" / path.stem / "track.json")
    if track_path not in inventory:
        raise PublishingError(f"{path}: track metadata is missing.")
    track = json.loads(github.text(commit, track_path))
    fields = [track.get("artist"), track.get("title")]
    if any(not isinstance(value, str) or not value.strip() for value in fields):
        raise PublishingError(f"{path}: artist or song title is missing.")
    title = " — ".join(value.strip() for value in fields)
    if len(title) > 100 or "<" in title or ">" in title:
        raise PublishingError(f"{path}: track title exceeds YouTube title constraints.")
    return title


def metadata(github, commit, post, channel, inventory):
    path = PurePosixPath(post["path"])
    captions = caption_paths(channel, path)
    caption = next((github.text(commit, p).strip() for p in captions if p in inventory), "")
    if channel.get("require_caption") and not caption:
        raise PublishingError(f"{post['path']}: a nonempty post caption is required.")
    description = caption or channel["default_description"]
    if len(description) > 5000 or "<" in description or ">" in description:
        raise PublishingError(f"{post['path']}: caption exceeds YouTube description constraints.")
    if channel.get("title_source") == "building":
        title = building_title(github, commit, path, channel, inventory)
    elif channel.get("title_source") == "track":
        title = track_title(github, commit, path, inventory)
    else:
        first_line = description.splitlines()[0].split("#", 1)[0].strip()
        title = first_line or path.stem.replace("-", " ").replace("_", " ").title()
        if not caption:
            title = path.stem.replace("-", " ").replace("_", " ").title()
        title = title if len(title) <= 100 else title[:97].rstrip() + "..."
    status = {"privacyStatus": "private", "publishAt": post["publish_at"],
              "selfDeclaredMadeForKids": channel["made_for_kids"]}
    if type(channel.get("contains_synthetic_media")) is bool:
        status["containsSyntheticMedia"] = channel["contains_synthetic_media"]
    return {"snippet": {"title": title, "description": description,
                        "categoryId": channel["category_id"]}, "status": status}


class YouTube:
    def __init__(self, token_json, expected_channel):
        from google.oauth2.credentials import Credentials
        from google.auth.transport.requests import Request as GoogleRequest
        from googleapiclient.discovery import build
        info = json.loads(token_json)
        if not info.get("refresh_token"):
            raise PublishingError("Channel credentials have no refresh token; reauthorize offline access.")
        credentials = Credentials.from_authorized_user_info(info, SCOPES)
        credentials.refresh(GoogleRequest())
        self.api = build("youtube", "v3", credentials=credentials, cache_discovery=False)
        channels = self.api.channels().list(part="id", mine=True).execute()["items"]
        if len(channels) != 1 or channels[0]["id"] != expected_channel:
            raise PublishingError("Authorized YouTube channel does not match the configured destination.")

    def upload(self, file, body):
        from googleapiclient.http import MediaFileUpload
        from googleapiclient.errors import HttpError
        media = MediaFileUpload(str(file), mimetype="video/mp4", chunksize=8 * 1024 * 1024, resumable=True)
        request = self.api.videos().insert(part="snippet,status", body=body, media_body=media,
                                          notifySubscribers=False)
        response = None
        # Do not initiate a new insert automatically after an ambiguous failure.
        while response is None:
            try:
                _, response = request.next_chunk(num_retries=0)
            except HttpError as exc:
                # Only a definitive rejection of session creation is retryable.
                # Never expose the HTTP exception, which may contain credentials.
                if rejected_upload_limit(exc, request.resumable_uri):
                    raise UploadLimitError("YouTube daily upload limit reached; channel deferred for 24 hours.") from None
                raise
        if not response.get("id"):
            raise PublishingError("Upload returned no video ID; inspect YouTube Studio before retrying.")
        return response["id"]

    def verify(self, video_id, post):
        items = self.api.videos().list(part="snippet,status", id=video_id).execute().get("items", [])
        if len(items) != 1:
            raise PublishingError("Uploaded video could not be verified.")
        item = items[0]
        status = item["status"]
        if item["snippet"]["channelId"] != post["channel_id"]:
            raise PublishingError("Uploaded video belongs to an unexpected channel.")
        if status.get("privacyStatus") != "private" or not status.get("publishAt"):
            raise PublishingError("YouTube did not retain the private scheduled publication settings.")
        if parse_time(status["publishAt"]) != parse_time(post["publish_at"]):
            raise PublishingError("YouTube returned a different publication time.")
        if status.get("uploadStatus") in {"failed", "rejected", "deleted"}:
            raise PublishingError("YouTube rejected or failed the uploaded video.")


def connect_channels(config, youtube_factory=YouTube):
    services = {}
    for name, channel in config["channels"].items():
        if not channel["enabled"]:
            continue
        token = os.environ.get(channel["token_env"])
        if not token:
            raise PublishingError(f"{name}: missing channel authorization secret {channel['token_env']}.")
        services[name] = youtube_factory(token, channel["channel_id"])
    if not services:
        raise PublishingError("No channels are enabled for connection verification.")
    return services


def upload_budget(config, ledger, name, now):
    """Count publisher uploads, using upload time rather than publication time."""
    cooldown = ledger.data.get("channel_cooldowns", {}).get(name, {})
    if cooldown.get("until") and parse_time(cooldown["until"]) > now:
        return 0
    events = {event["video_id"]: event["uploaded_at"]
              for event in ledger.data.get("upload_events", []) if event["channel"] == name}
    for key, record in ledger.records.items():
        if record["channel"] == name and record.get("uploaded_at"):
            events[record.get("video_id", key)] = record["uploaded_at"]
    cutoff = now - timedelta(hours=24)
    recent = sum(parse_time(at) > cutoff for at in events.values())
    return max(0, config.get("max_uploads_per_channel_per_24h", 100) - recent)


def execute(config, report, inventory, commit, github, ledger, youtube_factory=YouTube, sources=None):
    if os.environ.get("YOUTUBE_PUBLISHING_ENABLED") != "true":
        raise PublishingError("Publishing is disabled. Set YOUTUBE_PUBLISHING_ENABLED=true after channel setup.")
    if not github.token:
        raise PublishingError("A GitHub token is required to persist publishing state.")
    blocked = [n for n, c in report["channels"].items() if c["enabled"] and c["blocked"]]
    if blocked:
        raise PublishingError("Resolve interrupted uploads before continuing: " + ", ".join(blocked))
    posts = [p for p in report["posts"] if p["enabled"]]
    selected_sources = {}
    for post in posts:
        channel = config["channels"][post["channel"]]
        source = (sources or {}).get(post["channel"])
        if channel.get("source_ref") and (not source or source["ref"] != channel["source_ref"]
                or post.get("source_commit") != source["commit"]):
            raise PublishingError(f"{post['channel']}: source snapshot does not match its planned upload.")
        selected_sources[post["channel"]] = (
            (source["commit"], source["inventory"]) if source else (commit, inventory))
    # Verify every enabled destination, including when the lookahead is already full.
    services = connect_channels(config, youtube_factory)
    now = datetime.now(UTC)
    budgets = {name: upload_budget(config, ledger, name, now) for name in services}
    for name, budget in budgets.items():
        report["channels"][name]["upload_budget"] = budget
        if not budget:
            print(f"Deferred {name}: rolling upload budget or YouTube cooldown; will recheck automatically.")
    completed = []
    for post in posts:
        if len(completed) >= config["max_uploads_per_run"]:
            break
        if budgets[post["channel"]] <= 0:
            continue
        channel = config["channels"][post["channel"]]
        source_commit, source_inventory = selected_sources[post["channel"]]
        body = metadata(github, source_commit, post, channel, source_inventory)
        with tempfile.TemporaryDirectory(prefix="youtube-upload-") as directory:
            file = Path(directory) / "video.mp4"
            github.download(source_commit, source_inventory[post["path"]], file)
            record = {k: v for k, v in post.items() if k not in {"key", "enabled"}}
            record.update(status="uploading", source_commit=source_commit, title=body["snippet"]["title"])
            ledger.records[post["key"]] = record
            ledger.save()  # Must succeed BEFORE any call that can create a YouTube video.
            try:
                video_id = services[post["channel"]].upload(file, body)
            except UploadLimitError:
                # The upload session was explicitly rejected: no video exists.
                ledger.data.setdefault("deferred_uploads", []).append({
                    **record, "status": "not_uploaded", "reason": "uploadLimitExceeded",
                    "checked_at": stamp(datetime.now(UTC))})
                del ledger.records[post["key"]]
                ledger.data.setdefault("channel_cooldowns", {})[post["channel"]] = {
                    "until": stamp(datetime.now(UTC) + timedelta(hours=24)),
                    "reason": "uploadLimitExceeded"}
                ledger.save()
                budgets[post["channel"]] = 0
                print(f"Deferred {post['channel']}: YouTube daily upload limit; automatic retry after 24 hours.")
                continue
            record.update(video_id=video_id, status="uploaded", uploaded_at=stamp(datetime.now(UTC)))
            budgets[post["channel"]] -= 1
            ledger.save()  # If verification fails, keep the ID and never create a replacement blindly.
            try:
                services[post["channel"]].verify(video_id, post)
            except Exception:
                record["status"] = "needs_attention"
                ledger.save()
                raise PublishingError(f"{post['channel']}: inspect video {video_id}; schedule verification failed.") from None
            record["status"] = "scheduled"
            ledger.save()
            completed.append({**post, "video_id": video_id})
            print(f"Scheduled {post['channel']}: {video_id} for {post['local_time']}")
    return completed


def write_summary(report, completed, destination):
    lines = ["## YouTube publishing", "", f"Time zone: {report['timezone']}", "",
             "| Folder | Source branch | Daily releases | Eligible videos | Remaining | Connection |", "|---|---|---:|---:|---:|---|"]
    for name, data in report["channels"].items():
        status = "Needs reconciliation" if data["blocked"] else ("Enabled" if data["enabled"] else "Awaiting setup")
        lines.append(f"| {name} | {data['source_ref']} | {len(data['daily_slots'])} | {data['eligible']} | {data['remaining']} | {status} |")
    for name, data in report["channels"].items():
        if data["enabled"]:
            lines.append(f"\n{name} local release times: {', '.join(data['daily_slots'])}.")
    lines += ["", f"Previewed posts: {len(report['posts'])}. Uploaded this run: {len(completed)}.",
              f"Skipped guide-track videos needing a platform sound: {len(report['skipped'])}.", ""]
    for item in completed:
        lines.append(f"- {item['channel']}: https://youtu.be/{item['video_id']} — {item['local_time']}")
    result = "\n".join(lines) + "\n"
    print(result)
    if destination:
        with open(destination, "a") as out:
            out.write(result)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--config", type=Path, default=Path(__file__).with_name("channels.json"))
    parser.add_argument("--source-ref")
    parser.add_argument("--execute", action="store_true", help="Upload enabled channels; otherwise preview only")
    parser.add_argument("--check-connections", action="store_true",
                        help="Verify enabled channel credentials and IDs without uploading")
    parser.add_argument("--report", type=Path)
    args = parser.parse_args()
    try:
        config = json.loads(args.config.read_text())
        validate_config(config)
        if args.check_connections:
            for name in connect_channels(config):
                print(f"Verified authorization: {name} ({config['channels'][name]['channel_id']})")
            if not args.execute:
                return 0
        github = GitHub(config["repository"], os.environ.get("GH_TOKEN") or os.environ.get("GITHUB_TOKEN"))
        commit, inventory = github.inventory(args.source_ref or config["source_ref"])
        sources = load_channel_sources(config, github)
        ledger = Ledger(github, config["state_branch"])
        report = plan(config, inventory, ledger.records, datetime.now(UTC), sources)
        if args.report:
            args.report.write_text(json.dumps(report, indent=2) + "\n")
        completed = execute(config, report, inventory, commit, github, ledger, sources=sources) if args.execute else []
        write_summary(report, completed, os.environ.get("GITHUB_STEP_SUMMARY"))
    except Exception as exc:
        # Google HTTP exceptions can embed request URLs or tokens. Keep logs concise.
        message = str(exc) if isinstance(exc, PublishingError) else type(exc).__name__
        print(f"Publisher stopped: {message}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
