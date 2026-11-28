import { expect, it } from 'vitest';
import { withIntroSeen } from './intro-seen';

const parsed = (text: string | null) => (text === null ? null : (JSON.parse(text) as unknown));

it('writes a settings file that only marks the version greeted', () => {
  expect(parsed(withIntroSeen(null, '0.1.0'))).toEqual({ introSeenVersion: '0.1.0' });
});

it('keeps what a test put into the settings file', () => {
  const text = JSON.stringify({ noticeAccepted: true, language: 'en' });
  expect(parsed(withIntroSeen(text, '0.1.0'))).toEqual({
    noticeAccepted: true,
    language: 'en',
    introSeenVersion: '0.1.0',
  });
});

it('leaves a file that already names a greeted version untouched', () => {
  expect(withIntroSeen(JSON.stringify({ introSeenVersion: '0.0.1' }), '0.1.0')).toBeNull();
});
