# YouTube publishing

This publisher schedules existing finished videos from configured repository sections to their YouTube channels. It runs on GitHub's servers, so the laptop can be off after the videos have been pushed. No paid scheduling connector or running AI session is required.

**Current status: automatic GitHub Actions uploads are active for Architecture, Music Map, and Worst Lives. Architecture has resumed at five releases per day.** Its `enabled` setting is `true`, with channel-level `daily_slots` at 09:00, 11:30, 14:00, 16:30, and 19:00 America/New_York. Existing scheduled videos, upload history, and duplicate protection are preserved. All three configured channels previously passed `publishing/publisher.py --check-connections` against their exact channel IDs. Their separate authorized-user credentials are installed in `YOUTUBE_ARCHITECTURE_TOKEN`, `YOUTUBE_MUSIC_MAP_TOKEN`, and `YOUTUBE_WORST_LIVES_TOKEN`, and the Actions variable `YOUTUBE_PUBLISHING_ENABLED` is `true`. The Google Cloud project is `architecture-reels-publisher`; its OAuth app is **In production** and uses a Desktop client with `youtube.upload` and `youtube.readonly`.

The [first live publish run](https://github.com/AmarsChandra/architecture-reels/actions/runs/53036778846) succeeded and scheduled six new videos for January 3, 2027: three per channel at **09:00, 14:00, and 19:00 America/New_York**. A separate YouTube API readback verified all six processed videos, destination IDs, titles, matching caption descriptions, and publication times. None of these six had a regional restriction in that readback. All 21 pre-existing ledger records were preserved exactly; the ledger had 27 records after that activation. The original December 31–January 2 Studio schedule remains intact, including the blocked clip and its replacement. Music-samples and rhythm-music remain disabled. These activation runs used the original three-release cadence; the current cadence is described below.

Architecture captions are approved. Architecture videos go to [@GusArchitecture](https://www.youtube.com/@GusArchitecture), channel `UCyrj3OQavTQvvmLHX9r5HAg`. Music-map videos go to [@MusicMapFM](https://www.youtube.com/channel/UCb3aMCsyHU26-320pHs7lhg); its captions are approved too. Music-map titles use Artist — Song Title from track metadata, with captions kept as descriptions. Both destination authorizations have been verified.

The [January 1 live publish run](https://github.com/AmarsChandra/architecture-reels/actions/runs/53148036180) succeeded with the new Music Map cadence. It added four extra Music Map slots for January 2 and one for January 3, plus the remaining Architecture slot for January 4. January 2 now has seven Music Map releases. All 41 confirmed earlier records retained their original contents, IDs, and times. The absent Climbing Boy upload was checked in Studio and the authenticated uploads playlist, then moved to a reconciliation audit entry. Twenty earlier API upload times were seeded for the rolling budget. Worst Lives has ten uploads within the current 24-hour window, so further uploads are deferred automatically until capacity returns; its existing releases remain scheduled. All three channel credentials verified again, and all 39 publisher tests passed.

## Current schedule

- **Music Map: seven videos daily** at **07:00, 09:00, 11:30, 14:00, 16:30, 19:00, and 21:30 America/New_York**, starting January 2, 2027. Its channel-level `daily_slots` overrides the shared defaults.
- **Worst Lives: three videos daily** at **09:00, 14:00, and 19:00 America/New_York**.
- **Architecture: five videos daily** at **09:00, 11:30, 14:00, 16:30, and 19:00 America/New_York**, starting the next local calendar day after resuming. Existing scheduled videos keep their IDs and publication times. The extra slots are filled from unused finished videos and approved captions.
- The initial queue begins the following day. These are starting slots, not a claim about optimal audience times.
- The planner looks three days ahead and uploads at most 20 videos per run, ordered by publication time. A rolling budget of 10 publisher uploads per channel in 24 hours limits the initial backfill; it does not change the release cadence. The lookahead fills gradually as capacity becomes available. This is a local conservative budget, not a claim about YouTube’s actual channel limit.
- Pushes to the production branch and the existing workflow at minute 23 of every hour replenish the queue. Hourly checks allow deferred uploads to resume when the rolling budget permits. YouTube stores the exact publication times, so a delayed GitHub run does not determine the release time of videos already scheduled.
- The production/default branch is currently `claude/reels-factory`. Workflow triggers and `source_ref` must be updated together if that changes.

| Folder | Videos considered | Channel authorization secret |
|---|---|---|
| `architecture` | `architecture/videos/**/*.mp4` | `YOUTUBE_ARCHITECTURE_TOKEN` |
| `music-map` | `music-map/videos/**/*.mp4` | `YOUTUBE_MUSIC_MAP_TOKEN` |
| `worst-lives` (branch `worst-lives`) | `worst-lives/episodes/<episode>/<episode>.mp4` | `YOUTUBE_WORST_LIVES_TOKEN` |
| `music-samples` | `music-samples/videos/**/*.mp4` | `YOUTUBE_MUSIC_SAMPLES_TOKEN` |
| `rhythm-music` | `rhythm-music/videos/feet-road/**/*.mp4` | `YOUTUBE_RHYTHM_MUSIC_TOKEN` |

The rhythm queue uses the newest road style, avoiding a second upload of the classic variant. It skips any video whose stem has a `.sound.txt` anywhere in that section: those are guide tracks requiring a platform sound to be added manually. Road videos can reuse the matching classic video's caption. A missing caption uses the filename for the title and the channel's default description. Existing captions become descriptions, with their first line used for a title of at most 100 characters.

**Architecture titles are the building name only.** With `title_source: "building"`, the publisher reads `architecture/buildings/<slug>/facts.json` and uses its `building` field, preserving spelling and accents and omitting parenthetical aliases. For example, `200-clarendon-boston.mp4` is titled **200 Clarendon Street**, and `56-leonard.mp4` is titled **56 Leonard Street**. The caption remains the description. A missing building name stops that upload instead of using caption text as a title; `building_title_overrides` handles the occasional metadata entry that describes a structure rather than naming it.

The public [app information](https://amarschandra.github.io/architecture-reels/), [privacy policy](https://amarschandra.github.io/architecture-reels/privacy.html), and [terms](https://amarschandra.github.io/architecture-reels/terms.html) are served free by GitHub Pages from `/docs` on the separate `publisher-info` branch. That branch contains only these static information files; it is not an upload scheduler.

## Worst Lives branch

**Activation verified:** the [automatic publish run](https://github.com/AmarsChandra/architecture-reels/actions/runs/53073665529) succeeded and scheduled nine Worst Lives videos for January 1–3, 2027, at 09:00, 14:00, and 19:00 America/New_York. YouTube API readback confirmed all nine videos were processed, belonged to the correct channel, retained the exact times, and matched the pinned branch's titles and caption descriptions. All 27 earlier Architecture/Music Map records were preserved exactly; the ledger now has 36 records. The source had 28 finished captioned episodes when the run began. The publisher's 32 local tests passed, including branch pinning and duplicate protection.

Worst Lives is mapped to [@WorstLives](https://www.youtube.com/@WorstLives), channel `UCBy3oc4xmhHz0lakcASXKEQ`, with its own `YOUTUBE_WORST_LIVES_TOKEN` credential. Its channel-level `source_ref: "worst-lives"` makes the existing publisher read videos and captions from that branch. Architecture and Music Map continue to read the production/default branch.

The same hourly GitHub Actions run scans the latest Worst Lives branch, pins its commit, and fills the three-day lookahead at **09:00, 14:00, and 19:00 America/New_York**. A push to the default branch also replenishes all channels; a push only to `worst-lives` is picked up by the next hourly scan. No additional scheduler or running laptop is needed. `--source-ref` pins the default source; an explicit channel source is pinned separately at the start of that run.

Commit each final episode as `worst-lives/episodes/<episode>/<episode>.mp4` with a sibling `<episode>.caption.txt`. The caption's first line supplies the YouTube title, and its full contents supply the description. `video_layout: "episode"` excludes intermediate/build MP4s and differently named previews. `require_caption: true` skips episodes without captions and rejects empty captions before upload. The branch's `WORKFLOW.md` describes this publishing handoff.

The source branch and exact source commit are retained in each new Worst Lives ledger record. The existing path/blob deduplication and interrupted-upload protections apply across branch advances. Three daily releases require enough finished, captioned episodes; no video is repeated to fill an empty queue.

## Connect the channels

1. Create each YouTube channel and map each folder to its actual channel ID (`UC…`, 24 characters). A handle or display name is not the channel ID.
2. Create a Google Cloud project, enable **YouTube Data API v3**, configure its OAuth consent screen, and create an **OAuth client ID → Desktop app**. Download the client JSON outside the repository. Keep it and all authorization files private.
3. On a computer with a browser, install the libraries and authorize each destination separately:

   ```bash
   python3 -m venv publishing/.venv
   publishing/.venv/bin/python -m pip install -r publishing/requirements.txt
   publishing/.venv/bin/python publishing/authorize.py \
     --client-secrets /path/outside/repo/client_secret.json \
     --channel-id UC_REPLACE_WITH_REAL_CHANNEL_ID \
     --output publishing/.youtube-auth/architecture.json
   ```

   Repeat with each channel ID and a different output file. Select the matching channel during consent. The helper verifies the selection and saves a refresh token with restrictive file permissions, without printing it. It requests `youtube.upload` and `youtube.readonly` so the publisher can both upload and verify the destination and schedule.

4. Add each saved token JSON to the corresponding **GitHub repository → Settings → Secrets and variables → Actions → Secrets** name in the table. Do not commit tokens. If GitHub CLI is installed, it can read the private file directly:

   ```bash
   gh secret set YOUTUBE_ARCHITECTURE_TOKEN \
     --repo AmarsChandra/architecture-reels \
     < publishing/.youtube-auth/architecture.json
   ```

5. Edit `publishing/channels.json`: set each `channel_id`, explicitly choose its `made_for_kids` value, and set `enabled` to `true` for channels ready to launch. If applicable to that channel's content, add `contains_synthetic_media: true`; this is passed to YouTube's disclosure setting. Leave channels that are not ready disabled.
6. Merge the publisher onto the default branch. In **Actions → Schedule YouTube videos → Run workflow**, choose **preview**. Check the channel mappings, queue counts, and local release times. Preview performs no YouTube writes and needs no channel tokens.
7. Add the repository **Actions variable** `YOUTUBE_PUBLISHING_ENABLED=true`, then run the workflow with **publish**. It authorizes every destination before the first upload, uploads privately, sets the publication time, and verifies the settings returned by YouTube. Check the first batch in YouTube Studio. Thereafter pushes and the hourly workflow run automatically.

If the Google OAuth app is left in external **Testing** status, refresh tokens for these scopes can expire after seven days. Configure its production status appropriately for ongoing use and reauthorize if Google revokes or expires a token. A Google Cloud project and user consent are needed even though there is no paid scheduler.

## Preview locally

```bash
python3 publishing/publisher.py --report publishing/plan.json
python3 -m unittest discover -s publishing/tests -v
```

Before activating, run `python3 publishing/publisher.py --check-connections` with all enabled channel secrets available. This verifies the authorized channel IDs without uploading, even if the existing three-day queue is already full. `authorize.py --no-browser` prints a consent link for a manual browser flow if needed.

Preview uses Python 3.10+ and the standard library. Uploading also needs the dependencies in `requirements.txt`. A `GH_TOKEN` or `GITHUB_TOKEN` increases the allowance for repository reads; execution requires a token with repository contents write access to save state. The supplied workflow uses its built-in `GITHUB_TOKEN`.

The workflow downloads only the publisher's small source files. The publisher lists GitHub's file tree and streams just the selected videos at a pinned commit, checking their blob IDs before upload. It never clones the full video backlog, fetches source songs, renders new media, or changes the generation tools.

## Changing one channel’s cadence

Set `daily_slots` inside that channel’s configuration. The shared top-level slots remain the default for other channels. Music Map currently has seven slots, Architecture has five, and Worst Lives inherits the three shared default slots. Slot changes add future queue openings and preserve existing videos, times, and duplicate protection. America/New_York follows daylight saving automatically.

The ledger stores each new API upload’s `uploaded_at` time, separate from its scheduled `publish_at`. `upload_events` seeds the rolling budget for older API uploads, without modifying their original records. YouTube publication timestamps can change when a private video becomes public, so they must not be used as upload times for rate limiting. Uploads made manually outside this publisher are not included in this local budget.

If YouTube returns `uploadLimitExceeded` while rejecting creation of a new resumable session, the publisher records the rejected attempt in `deferred_uploads`, removes only that unaccepted intent, and saves a 24-hour channel cooldown. Other channels continue; the same hourly workflow retries after the cooldown. An error after a session has started remains ambiguous and retains the original blocking intent.

## State and interrupted uploads

The initial batch is recorded in the state branch, including the two architecture videos that were already public. One globally blocked music clip (13th Floor Elevators — You're Gonna Miss Me) was held private and replaced in its December 31 14:00 slot by A Tribe Called Quest — Electric Relaxation. The a-ha clip is restricted in Belarus and Russia; Electric Relaxation is restricted in Russia. Other scheduled clips currently show no worldwide block.

The separate `youtube-publishing-state` branch contains `publishing-state.json`, with video paths, source blob IDs, destination channel IDs, publication times, and YouTube video IDs. It contains no authorization data. The publisher creates that branch only during execution; preview never creates it.

- A durable `uploading` entry is written **before** a video insert begins.
- The returned video ID is saved as `uploaded` before checking YouTube's schedule.
- Successful verification changes the record to `scheduled`.
- `uploading`, `uploaded`, or `needs_attention` records stop further execution until reconciled. A network interruption can happen after YouTube accepted the upload, so restarting must not create another insert blindly.
- A known path or blob ID is not uploaded again. Re-rendering an already used filename does not silently repost it. Changing a connected channel ID with an existing history also stops execution.

To reconcile an interrupted upload, inspect the correct channel in YouTube Studio. If the video exists, verify its channel, visibility, and scheduled time, add its ID to the record if missing, and mark it `scheduled`. If it definitely does not exist, remove that intent entry before retrying. For an existing video with an incorrect schedule, fix it in Studio before marking the entry scheduled. Do not delete the state branch or reset records for published videos. Do not run a separate local execution at the same time as the workflow; workflow runs serialize with one shared concurrency group.

YouTube processing or later platform restrictions can still affect a video after this initial schedule check; a saved `scheduled` record is not a guarantee that the eventual public video remains available.

## Cost

The design avoids paid social schedulers. Standard GitHub-hosted Actions runners are free for this public repository; private repositories use the account's included allowances. YouTube API quotas still apply. No long-lived server is required, and generated video storage stays in the existing repository.

References: [YouTube upload setup](https://developers.google.com/youtube/data/guides/uploading_a_video), [scheduled publication fields](https://developers.google.com/youtube/data/reference/rest/v3/videos#status.publishAt), [OAuth refresh-token expiration](https://developers.google.com/identity/protocols/oauth2#expiration), [GitHub Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions).
