#!/usr/bin/env python3
"""Authorize one YouTube channel and save its refresh token locally with mode 0600."""
import argparse
import json
import os
from pathlib import Path
import re
import sys

from publisher import SCOPES


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--client-secrets", type=Path, required=True)
    parser.add_argument("--channel-id", required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--no-browser", action="store_true",
                        help="Print the Google authorization URL instead of opening a browser")
    args = parser.parse_args()
    if not re.fullmatch(r"UC[A-Za-z0-9_-]{22}", args.channel_id):
        parser.error("--channel-id must be a YouTube channel ID, beginning UC, not a handle.")
    if args.output.exists():
        parser.error("The output already exists. Choose a new filename or remove the old token first.")
    try:
        from google_auth_oauthlib.flow import InstalledAppFlow
        from googleapiclient.discovery import build
        flow = InstalledAppFlow.from_client_secrets_file(str(args.client_secrets), SCOPES)
        credentials = flow.run_local_server(host="localhost", port=0, prompt="consent",
                                            access_type="offline", open_browser=not args.no_browser)
        youtube = build("youtube", "v3", credentials=credentials, cache_discovery=False)
        channels = youtube.channels().list(part="id,snippet", mine=True).execute().get("items", [])
        if len(channels) != 1 or channels[0]["id"] != args.channel_id:
            print("The selected account is not the requested channel. Choose the correct channel and try again.", file=sys.stderr)
            return 1
        if not credentials.refresh_token:
            print("No refresh token was issued. Revoke this app's prior access and authorize offline access again.", file=sys.stderr)
            return 1
        args.output.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
        fd = os.open(args.output, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
        with os.fdopen(fd, "w") as out:
            out.write(credentials.to_json() + "\n")
        print(f"Authorized {channels[0]['snippet']['title']} ({args.channel_id}).")
        print(f"Credentials saved to {args.output}; add their contents to the matching GitHub Actions secret.")
        print("Keep this file private. Its contents have not been printed.")
    except Exception as exc:
        print(f"Authorization stopped: {type(exc).__name__}. Credentials have not been printed.", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
