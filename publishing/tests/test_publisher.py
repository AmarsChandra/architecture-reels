import copy
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import sys
from types import SimpleNamespace
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import publisher as p


def config():
    data = json.loads(Path(p.__file__).with_name('channels.json').read_text())
    data['channels'] = {'architecture': data['channels']['architecture']}
    # Default-slot fixtures remain independent of the production channel override.
    data['channels']['architecture'].pop('daily_slots', None)
    data['channels']['architecture'].update(enabled=True, channel_id='UC' + 'a' * 22, made_for_kids=False)
    # Most scheduling/execution fixtures use synthetic clips without building metadata.
    data['channels']['architecture']['title_source'] = 'caption'
    return data


def inventory(n=12):
    return {f'architecture/videos/video-{i:02}.mp4': {
        'path': f'architecture/videos/video-{i:02}.mp4', 'sha': f'blob-{i}', 'size': 4}
        for i in range(n)}


NOW = datetime(2026, 12, 30, 12, tzinfo=timezone.utc)


class SchedulingTests(unittest.TestCase):
    def test_three_posts_per_day_in_channel_timezone(self):
        report = p.plan(config(), inventory(), {}, NOW)
        self.assertEqual(len(report['posts']), 9)
        self.assertEqual([x['publish_at'] for x in report['posts'][:3]], [
            '2026-12-31T14:00:00Z', '2026-12-31T19:00:00Z', '2027-01-01T00:00:00Z'])

    def test_daylight_saving_preserves_wall_clock_slots(self):
        report = p.plan(config(), inventory(), {}, datetime(2027, 3, 13, 12, tzinfo=timezone.utc))
        self.assertEqual(report['posts'][0]['publish_at'], '2027-03-14T13:00:00Z')
        self.assertTrue(report['posts'][0]['local_time'].endswith('-04:00'))

    def test_existing_uploads_occupy_slots_and_are_not_reposted(self):
        first = p.plan(config(), inventory(), {}, NOW)['posts'][0]
        record = {**first, 'status': 'scheduled'}
        report = p.plan(config(), inventory(), {first['key']: record}, NOW)
        self.assertEqual(len(report['posts']), 8)
        self.assertNotIn(first['path'], [x['path'] for x in report['posts']])
        self.assertNotIn(first['publish_at'], [x['publish_at'] for x in report['posts']])

    def test_renames_and_rerenders_do_not_repeat_existing_videos(self):
        first = p.plan(config(), inventory(), {}, NOW)['posts'][0]
        videos = inventory()
        videos[first['path']]['sha'] = 'rerendered'
        videos['architecture/videos/renamed.mp4'] = {
            'path': 'architecture/videos/renamed.mp4', 'sha': first['blob_sha'], 'size': 4}
        report = p.plan(config(), videos, {'old': {**first, 'status': 'scheduled'}}, NOW)
        self.assertNotIn(first['path'], [x['path'] for x in report['posts']])
        self.assertNotIn('architecture/videos/renamed.mp4', [x['path'] for x in report['posts']])

    def test_uncertain_upload_blocks_channel(self):
        first = p.plan(config(), inventory(), {}, NOW)['posts'][0]
        for status in ('uploading', 'uploaded', 'needs_attention'):
            with self.subTest(status=status):
                report = p.plan(config(), inventory(), {'old': {**first, 'status': status}}, NOW)
                self.assertTrue(report['channels']['architecture']['blocked'])
                self.assertEqual(report['posts'], [])

    def test_channel_id_cannot_silently_change(self):
        first = p.plan(config(), inventory(), {}, NOW)['posts'][0]
        data = config()
        data['channels']['architecture']['channel_id'] = 'UC' + 'b' * 22
        with self.assertRaisesRegex(p.PublishingError, 'channel ID changed'):
            p.plan(data, inventory(), {'old': {**first, 'status': 'scheduled'}}, NOW)

    def test_road_style_and_platform_sound_exclusions(self):
        data = json.loads(Path(p.__file__).with_name('channels.json').read_text())
        data['channels'] = {'rhythm-music': data['channels']['rhythm-music']}
        files = {}
        for path in ['rhythm-music/videos/feet-road/original.mp4',
                     'rhythm-music/videos/feet/original.mp4',
                     'rhythm-music/videos/feet-road/song.mp4',
                     'rhythm-music/videos/feet/song.sound.txt']:
            files[path] = {'path': path, 'sha': path, 'size': 4}
        report = p.plan(data, files, {}, NOW)
        self.assertEqual([x['path'] for x in report['posts']], ['rhythm-music/videos/feet-road/original.mp4'])
        self.assertEqual(report['skipped'][0]['reason'], 'requires_platform_sound')

    def test_five_per_day_requires_only_slot_change(self):
        data = config()
        data['daily_slots'] = ['09:00', '11:30', '14:00', '16:30', '19:00']
        report = p.plan(data, inventory(20), {}, NOW)
        self.assertEqual(len(report['posts']), 15)

    def test_enabled_channels_require_explicit_audience_setting(self):
        data = config()
        data['channels']['architecture']['made_for_kids'] = None
        with self.assertRaisesRegex(p.PublishingError, 'made_for_kids'):
            p.validate_config(data)

    def test_all_four_channels_receive_first_day_slots_before_later_days(self):
        data = json.loads(Path(p.__file__).with_name('channels.json').read_text())
        data['channels'] = {name: channel for name, channel in data['channels'].items()
                            if not channel.get('source_ref')}
        data['max_uploads_per_run'] = 12
        data['channels']['music-map'].pop('daily_slots', None)
        data['channels']['architecture'].pop('daily_slots', None)
        files = {}
        for name, channel in data['channels'].items():
            for i in range(12):
                path = channel['video_prefix'] + f'clip-{i:02}.mp4'
                files[path] = {'path': path, 'sha': f'{name}-{i}', 'size': 4}
        report = p.plan(data, files, {}, NOW)
        batch = report['posts'][:data['max_uploads_per_run']]
        for name in data['channels']:
            self.assertEqual(sum(x['channel'] == name for x in batch), 3)

    def test_music_map_and_architecture_use_separate_slot_overrides(self):
        data = json.loads(Path(p.__file__).with_name('channels.json').read_text())
        data['channels'].pop('worst-lives')
        files = {}
        for name, channel in data['channels'].items():
            for i in range(30):
                path = channel['video_prefix'] + f'clip-{i:02}.mp4'
                files[path] = {'path': path, 'sha': f'{name}-{i}', 'size': 4}
        report = p.plan(data, files, {}, NOW)
        self.assertEqual(sum(x['channel'] == 'music-map' for x in report['posts']), 21)
        self.assertEqual(sum(x['channel'] == 'architecture' for x in report['posts']), 15)
        first = next(x for x in report['posts'] if x['channel'] == 'music-map')
        self.assertEqual(first['local_time'], '2026-12-31T07:00:00-05:00')
        previous = {first['key']: {**first, 'status': 'scheduled', 'video_id': 'existing'}}
        again = p.plan(data, files, previous, NOW)
        music = [x for x in again['posts'] if x['channel'] == 'music-map']
        self.assertEqual(len(music), 20)
        self.assertNotIn(first['path'], [x['path'] for x in music])
        self.assertNotIn(first['publish_at'], [x['publish_at'] for x in music])

    def test_channel_slots_validate_and_follow_daylight_saving(self):
        data = config()
        data['channels']['architecture']['daily_slots'] = ['07:00', '21:30']
        report = p.plan(data, inventory(), {}, datetime(2027, 3, 13, 12, tzinfo=timezone.utc))
        self.assertEqual(report['posts'][0]['publish_at'], '2027-03-14T11:00:00Z')
        for slots in ([], ['09:00', '09:00'], ['25:00']):
            data['channels']['architecture']['daily_slots'] = slots
            with self.assertRaises(p.PublishingError):
                p.validate_config(data)


class MetadataTests(unittest.TestCase):
    def test_track_title_uses_artist_then_song_and_preserves_caption(self):
        channel = config()['channels']['architecture']
        channel['title_source'] = 'track'
        contents = {'music-map/videos/example.caption.txt': 'Approved music caption',
                    'music-map/tool/tracks/example/track.json': json.dumps({
                        'artist': '10cc', 'title': "I'm Not In Love"})}
        class Source:
            def text(self, commit, path):
                return contents[path]
        result = p.metadata(Source(), 'commit', {'path': 'music-map/videos/example.mp4',
                            'publish_at': '2027-01-01T14:00:00Z'}, channel, contents)
        self.assertEqual(result['snippet']['title'], "10cc — I'm Not In Love")
        self.assertEqual(result['snippet']['description'], 'Approved music caption')

    def building_metadata(self, slug, building, caption='A corrected caption. #architecture'):
        data = config()
        channel = data['channels']['architecture']
        channel['title_source'] = 'building'
        path = f'architecture/videos/{slug}.mp4'
        contents = {f'architecture/videos/{slug}.caption.txt': caption,
                    f'architecture/buildings/{slug}/facts.json': json.dumps({'building': building})}
        class Source:
            def text(self, commit, file):
                return contents[file]
        return Source(), channel, contents, {'path': path, 'publish_at': '2027-01-01T14:00:00Z'}

    def test_building_name_is_title_and_caption_remains_description(self):
        source, channel, files, post = self.building_metadata(
            '200-clarendon-boston', '200 Clarendon Street (formerly the John Hancock Tower)')
        body = p.metadata(source, 'pinned-commit', post, channel, files)
        self.assertEqual(body['snippet']['title'], '200 Clarendon Street')
        self.assertEqual(body['snippet']['description'], 'A corrected caption. #architecture')

    def test_building_name_preserves_accents_and_official_spelling(self):
        source, channel, files, post = self.building_metadata('ait-benhaddou', 'Aït Benhaddou')
        body = p.metadata(source, 'pinned-commit', post, channel, files)
        self.assertEqual(body['snippet']['title'], 'Aït Benhaddou')

    def test_missing_building_metadata_does_not_turn_caption_into_title(self):
        source, channel, files, post = self.building_metadata('example', 'Example')
        del files['architecture/buildings/example/facts.json']
        with self.assertRaisesRegex(p.PublishingError, 'building metadata is missing'):
            p.metadata(source, 'pinned-commit', post, channel, files)

    def test_descriptive_metadata_can_use_a_concise_name_override(self):
        source, channel, files, post = self.building_metadata('ndsm-shipyard-crane', 'A former shipyard tower crane')
        channel['building_title_overrides'] = {'ndsm-shipyard-crane': 'NDSM Shipyard Crane'}
        body = p.metadata(source, 'pinned-commit', post, channel, files)
        self.assertEqual(body['snippet']['title'], 'NDSM Shipyard Crane')


class FakeGitHub:
    token = 'test-token'
    def text(self, commit, path):
        return 'Example caption #architecture'
    def download(self, commit, item, destination):
        Path(destination).write_bytes(b'test')


class FakeLedger:
    def __init__(self, fail_on_save=None):
        self.records = {}
        self.data = {'version': 1, 'records': self.records}
        self.snapshots = []
        self.fail_on_save = fail_on_save
    def save(self):
        if len(self.snapshots) + 1 == self.fail_on_save:
            raise p.PublishingError('state storage unavailable')
        self.snapshots.append(copy.deepcopy(self.records))


class SourceBranchTests(unittest.TestCase):
    def setUp(self):
        self.data = config()
        channel = json.loads(Path(p.__file__).with_name('channels.json').read_text())['channels']['worst-lives']
        self.data['channels'] = {'worst-lives': channel}
        self.path = 'worst-lives/episodes/tree_eater/tree_eater.mp4'
        self.caption = self.path.removesuffix('.mp4') + '.caption.txt'
        self.files = {self.path: {'path': self.path, 'sha': 'finished-blob', 'size': 4},
                      self.caption: {'path': self.caption, 'sha': 'caption-blob', 'size': 4}}
        self.sources = {'worst-lives': {'ref': 'worst-lives', 'commit': 'episode-commit',
                                       'inventory': self.files}}

    def test_branch_inventory_is_pinned_once_and_kept_separate(self):
        calls = []
        class GitHub:
            def inventory(inner, ref):
                calls.append(ref)
                return 'episode-commit', self.files
        self.data['channels']['another'] = copy.deepcopy(self.data['channels']['worst-lives'])
        result = p.load_channel_sources(self.data, GitHub())
        self.assertEqual(calls, ['worst-lives'])
        self.assertEqual(result['worst-lives']['commit'], 'episode-commit')
        self.assertIs(result['another']['inventory'], self.files)

    def test_plan_uses_only_the_configured_branch(self):
        wrong = {'worst-lives/episodes/wrong/wrong.mp4': {'path': 'wrong', 'sha': 'wrong', 'size': 4}}
        post = p.plan(self.data, wrong, {}, NOW, self.sources)['posts'][0]
        self.assertEqual(post['path'], self.path)
        self.assertEqual(post['source_commit'], 'episode-commit')
        self.assertEqual(post['source_ref'], 'worst-lives')
        self.assertEqual(post['local_time'], '2026-12-31T09:00:00-05:00')

    def test_missing_branch_snapshot_cannot_fall_back_to_default_branch(self):
        with self.assertRaisesRegex(p.PublishingError, 'source branch has not been loaded'):
            p.plan(self.data, self.files, {}, NOW)

    def test_only_final_episodes_with_post_captions_are_eligible(self):
        files = copy.deepcopy(self.files)
        for path in ('worst-lives/episodes/tree_eater/build/video_silent.mp4',
                     'worst-lives/episodes/tree_eater/preview.mp4',
                     'worst-lives/episodes/unfinished/unfinished.mp4'):
            files[path] = {'path': path, 'sha': path, 'size': 4}
        videos, skipped = p.eligible_videos(self.data['channels']['worst-lives'], files)
        self.assertEqual([x['path'] for x in videos], [self.path])
        self.assertEqual(sorted(x['reason'] for x in skipped),
                         ['missing_caption', 'not_final_episode', 'not_final_episode'])

    def test_empty_required_caption_stops_metadata(self):
        class Source:
            def text(inner, commit, path):
                return '  '
        with self.assertRaisesRegex(p.PublishingError, 'nonempty post caption'):
            p.metadata(Source(), 'episode-commit', {'path': self.path},
                       self.data['channels']['worst-lives'], self.files)

    def test_execution_uses_the_same_branch_for_metadata_media_and_ledger(self):
        calls = []
        class GitHub(FakeGitHub):
            def text(inner, commit, path):
                calls.append(('caption', commit, path))
                return 'The Tree Eater\n\nPost caption #history'
            def download(inner, commit, item, destination):
                calls.append(('video', commit, item['path']))
                super().download(commit, item, destination)
        class Service:
            def __init__(inner, token, channel_id):
                pass
            def upload(inner, file, body):
                self.assertEqual(body['snippet']['title'], 'The Tree Eater')
                self.assertEqual(body['snippet']['description'], 'The Tree Eater\n\nPost caption #history')
                return 'episode-video-id'
            def verify(inner, video_id, post):
                pass
        ledger = FakeLedger()
        report = p.plan(self.data, {}, {}, NOW, self.sources)
        with patch.dict(os.environ, {'YOUTUBE_PUBLISHING_ENABLED': 'true', 'YOUTUBE_WORST_LIVES_TOKEN': '{}'}):
            p.execute(self.data, report, {}, 'default-commit', GitHub(), ledger,
                      Service, sources=self.sources)
        self.assertEqual(calls, [('caption', 'episode-commit', self.caption),
                                 ('video', 'episode-commit', self.path)])
        record = ledger.records['worst-lives:' + self.path]
        self.assertEqual(record['source_commit'], 'episode-commit')
        self.assertEqual(record['source_ref'], 'worst-lives')
        self.assertEqual(record['video_id'], 'episode-video-id')
        self.assertEqual(record['status'], 'scheduled')

    def test_source_mismatch_stops_before_authorization_or_ledger_write(self):
        report = p.plan(self.data, {}, {}, NOW, self.sources)
        self.sources['worst-lives']['commit'] = 'different-commit'
        ledger = FakeLedger()
        def reject(*args):
            self.fail('No channel should be authorized for a mismatched source snapshot')
        with patch.dict(os.environ, {'YOUTUBE_PUBLISHING_ENABLED': 'true'}):
            with self.assertRaisesRegex(p.PublishingError, 'snapshot does not match'):
                p.execute(self.data, report, {}, 'default-commit', FakeGitHub(), ledger,
                          reject, sources=self.sources)
        self.assertEqual(ledger.records, {})

    def test_branch_advance_does_not_repost_an_existing_episode(self):
        post = p.plan(self.data, {}, {}, NOW, self.sources)['posts'][0]
        records = {post['key']: {**post, 'status': 'scheduled', 'video_id': 'already-uploaded'}}
        self.sources['worst-lives']['commit'] = 'new-branch-head'
        self.files[self.path]['sha'] = 'rerendered-episode'
        report = p.plan(self.data, {}, records, NOW, self.sources)
        self.assertEqual(report['posts'], [])


class ExecutionTests(unittest.TestCase):
    def setUp(self):
        self.data = config()
        self.data['max_uploads_per_run'] = 1
        self.files = inventory()
        self.report = p.plan(self.data, self.files, {}, NOW)
        self.calls = []
        owner = self
        class Service:
            def __init__(self, token, channel_id):
                owner.calls.append('authorize')
            def upload(self, file, body):
                owner.calls.append('upload')
                return 'video-id'
            def verify(self, video_id, post):
                owner.calls.append('verify')
        self.service = Service
        self.environment = patch.dict(os.environ, {
            'YOUTUBE_PUBLISHING_ENABLED': 'true', 'YOUTUBE_ARCHITECTURE_TOKEN': '{}'})
        self.environment.start()
        self.addCleanup(self.environment.stop)

    def run_upload(self, ledger, factory=None):
        return p.execute(self.data, self.report, self.files, 'pinned-commit',
                         FakeGitHub(), ledger, factory or self.service)

    def test_durable_intent_precedes_upload_and_result_is_verified(self):
        ledger = FakeLedger()
        self.run_upload(ledger)
        statuses = [next(iter(s.values()))['status'] for s in ledger.snapshots]
        self.assertEqual(statuses, ['uploading', 'uploaded', 'scheduled'])
        self.assertEqual(self.calls, ['authorize', 'upload', 'verify'])
        self.assertEqual(next(iter(ledger.records.values()))['video_id'], 'video-id')
        self.assertIn('uploaded_at', next(iter(ledger.records.values())))

    def test_rolling_budget_uses_upload_time_and_deduplicates_seed_events(self):
        ledger = FakeLedger()
        self.data['max_uploads_per_channel_per_24h'] = 3
        ledger.data['upload_events'] = [
            {'channel': 'architecture', 'video_id': 'recent', 'uploaded_at': '2026-12-30T11:00:00Z'},
            {'channel': 'architecture', 'video_id': 'old', 'uploaded_at': '2026-12-29T12:00:00Z'}]
        ledger.records['recent'] = {'channel': 'architecture', 'video_id': 'recent',
                                    'uploaded_at': '2026-12-30T11:00:00Z',
                                    'publish_at': '2027-01-03T14:00:00Z'}
        self.assertEqual(p.upload_budget(self.data, ledger, 'architecture', NOW), 2)
        self.assertEqual(p.upload_budget(self.data, ledger, 'other', NOW), 3)
        ledger.data['channel_cooldowns'] = {'architecture': {'until': '2026-12-31T12:00:00Z'}}
        self.assertEqual(p.upload_budget(self.data, ledger, 'architecture', NOW), 0)
        self.assertEqual(p.upload_budget(self.data, ledger, 'architecture',
                                        datetime(2026, 12, 31, 12, tzinfo=timezone.utc)), 3)

    def test_budget_exhaustion_skips_media_and_rechecks_authorization(self):
        ledger = FakeLedger()
        self.data['max_uploads_per_channel_per_24h'] = 1
        ledger.data['upload_events'] = [{'channel': 'architecture', 'video_id': 'recent',
                                        'uploaded_at': p.stamp(datetime.now(timezone.utc))}]
        self.assertEqual(self.run_upload(ledger), [])
        self.assertEqual(self.calls, ['authorize'])
        self.assertEqual(ledger.snapshots, [])

    def test_known_upload_limit_records_cooldown_without_ambiguous_intent(self):
        class Limited(self.service):
            def upload(self, file, body):
                raise p.UploadLimitError('daily cap')
        ledger = FakeLedger()
        self.assertEqual(self.run_upload(ledger, Limited), [])
        self.assertEqual(ledger.records, {})
        self.assertEqual(ledger.data['deferred_uploads'][0]['reason'], 'uploadLimitExceeded')
        self.assertIn('architecture', ledger.data['channel_cooldowns'])
        self.assertFalse(p.plan(self.data, self.files, ledger.records, NOW)['channels']['architecture']['blocked'])

    def test_only_explicit_rejection_before_session_creation_is_retryable(self):
        error = SimpleNamespace(resp=SimpleNamespace(status=400),
                                content=b'{"error":{"errors":[{"reason":"uploadLimitExceeded"}]}}')
        self.assertTrue(p.rejected_upload_limit(error, None))
        self.assertFalse(p.rejected_upload_limit(error, 'existing-session'))
        error.resp.status = 403
        self.assertFalse(p.rejected_upload_limit(error, None))
        error.resp.status = 400
        for content in (b'{"error":{"errors":[{"reason":"invalidTitle"}]}}', b'not-json'):
            error.content = content
            self.assertFalse(p.rejected_upload_limit(error, None))

    def test_per_run_budget_cannot_be_exceeded_by_multiple_posts(self):
        self.data['max_uploads_per_run'] = 20
        self.data['max_uploads_per_channel_per_24h'] = 1
        self.report['posts'] = self.report['posts'][:3]
        ledger = FakeLedger()
        self.assertEqual(len(self.run_upload(ledger)), 1)
        self.assertEqual(self.calls.count('upload'), 1)

    def test_no_upload_if_initial_checkpoint_cannot_be_saved(self):
        with self.assertRaisesRegex(p.PublishingError, 'storage unavailable'):
            self.run_upload(FakeLedger(fail_on_save=1))
        self.assertEqual(self.calls, ['authorize'])

    def test_ambiguous_upload_failure_is_not_retried(self):
        owner = self
        class Broken(self.service):
            def upload(self, file, body):
                owner.calls.append('upload')
                raise TimeoutError('network timeout')
        ledger = FakeLedger()
        with self.assertRaises(TimeoutError):
            self.run_upload(ledger, Broken)
        self.assertEqual(self.calls.count('upload'), 1)
        report = p.plan(self.data, self.files, ledger.records, NOW)
        self.assertTrue(report['channels']['architecture']['blocked'])

    def test_failed_verification_retains_id_and_blocks_reupload(self):
        class Broken(self.service):
            def verify(self, video_id, post):
                raise RuntimeError('YouTube did not retain schedule')
        ledger = FakeLedger()
        with self.assertRaisesRegex(p.PublishingError, 'verification failed'):
            self.run_upload(ledger, Broken)
        record = next(iter(ledger.records.values()))
        self.assertEqual(record['status'], 'needs_attention')
        self.assertEqual(record['video_id'], 'video-id')

    def test_wrong_channel_authorization_stops_before_state_mutation(self):
        def reject(token, expected):
            raise p.PublishingError('Authorized channel does not match')
        ledger = FakeLedger()
        with self.assertRaisesRegex(p.PublishingError, 'does not match'):
            self.run_upload(ledger, reject)
        self.assertEqual(ledger.records, {})

    def test_global_switch_blocks_uploads(self):
        with patch.dict(os.environ, {'YOUTUBE_PUBLISHING_ENABLED': 'false'}):
            with self.assertRaisesRegex(p.PublishingError, 'Publishing is disabled'):
                self.run_upload(FakeLedger())
        self.assertEqual(self.calls, [])

    def test_full_queue_still_checks_channel_authorization(self):
        self.report['posts'] = []
        ledger = FakeLedger()
        self.assertEqual(self.run_upload(ledger), [])
        self.assertEqual(self.calls, ['authorize'])
        self.assertEqual(ledger.snapshots, [])

    def test_connection_check_does_not_require_publishing_to_be_enabled(self):
        with patch.dict(os.environ, {'YOUTUBE_PUBLISHING_ENABLED': 'false'}):
            services = p.connect_channels(self.data, self.service)
        self.assertEqual(set(services), {'architecture'})
        self.assertEqual(self.calls, ['authorize'])

    def test_connection_check_requires_each_enabled_channel_secret(self):
        with patch.dict(os.environ, {}, clear=True):
            with self.assertRaisesRegex(p.PublishingError, 'YOUTUBE_ARCHITECTURE_TOKEN'):
                p.connect_channels(self.data, self.service)
        self.assertEqual(self.calls, [])


if __name__ == '__main__':
    unittest.main()
