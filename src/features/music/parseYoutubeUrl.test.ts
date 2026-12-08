import { describe, expect, it } from 'vitest';
import { parseYoutubeUrl } from './parseYoutubeUrl';

const V = 'dQw4w9WgXcQ';
const L = 'PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG';
const video = { kind: 'video', videoId: V };

describe('parseYoutubeUrl', () => {
  it.each([
    ['watch', `https://www.youtube.com/watch?v=${V}`],
    ['watch without www', `https://youtube.com/watch?v=${V}`],
    ['watch without scheme', `youtube.com/watch?v=${V}`],
    ['watch over http', `http://www.youtube.com/watch?v=${V}`],
    ['watch with &t and &si', `https://www.youtube.com/watch?v=${V}&t=42s&si=abcDEF123`],
    ['watch with v not first', `https://www.youtube.com/watch?feature=share&v=${V}`],
    ['youtu.be', `https://youtu.be/${V}`],
    ['youtu.be with ?si & t', `https://youtu.be/${V}?si=XyZ_123&t=10`],
    ['youtu.be without scheme', `youtu.be/${V}`],
    ['live', `https://www.youtube.com/live/${V}?feature=shared`],
    ['shorts', `https://youtube.com/shorts/${V}`],
    ['embed', `https://www.youtube.com/embed/${V}?autoplay=1`],
    ['nocookie embed', `https://www.youtube-nocookie.com/embed/${V}`],
    ['music.youtube.com', `https://music.youtube.com/watch?v=${V}&feature=share`],
    ['m.youtube.com', `https://m.youtube.com/watch?v=${V}`],
    ['uppercase host', `HTTPS://WWW.YOUTUBE.COM/watch?v=${V}`],
    ['surrounding whitespace', `   https://youtu.be/${V}  \n`],
    ['bare id', V],
    ['bare id with - and _', 'a-B_c-D_e-F'],
    ['radio mix list is ignored', `https://www.youtube.com/watch?v=${V}&list=RD${V}&start_radio=1`],
  ])('video: %s', (_name, input) => {
    const expected = _name === 'bare id with - and _' ? { kind: 'video', videoId: 'a-B_c-D_e-F' } : video;
    expect(parseYoutubeUrl(input)).toEqual(expected);
  });

  it.each([
    ['playlist page', `https://www.youtube.com/playlist?list=${L}`, { kind: 'playlist', listId: L }],
    ['music playlist', `https://music.youtube.com/playlist?list=${L}`, { kind: 'playlist', listId: L }],
    ['watch + list → video first', `https://www.youtube.com/watch?v=${V}&list=${L}&index=3`, { kind: 'playlist', listId: L, videoId: V }],
    ['youtu.be + list', `https://youtu.be/${V}?list=${L}`, { kind: 'playlist', listId: L, videoId: V }],
    ['embed videoseries', `https://www.youtube.com/embed/videoseries?list=${L}`, { kind: 'playlist', listId: L }],
  ])('playlist: %s', (_name, input, expected) => {
    expect(parseYoutubeUrl(input)).toEqual(expected);
  });

  it.each([
    ['empty', ''],
    ['whitespace', '   '],
    ['plain words', 'lofi hip hop'],
    ['other host', `https://vimeo.com/${V}`],
    ['lookalike host', `https://youtube.com.evil.com/watch?v=${V}`],
    ['lookalike suffix', `https://notyoutube.com/watch?v=${V}`],
    ['javascript scheme', `javascript:alert('${V}')`],
    ['ftp scheme', `ftp://youtube.com/watch?v=${V}`],
    ['too short id', 'https://youtu.be/abc'],
    ['too long bare id', 'dQw4w9WgXcQQ'],
    ['bad chars in id', 'https://www.youtube.com/watch?v=dQw4w9WgX!Q'],
    ['watch without v', 'https://www.youtube.com/watch?t=10'],
    ['channel page', 'https://www.youtube.com/@LofiGirl'],
    ['homepage', 'https://www.youtube.com/'],
    ['invalid list id', 'https://www.youtube.com/playlist?list=bad'],
    ['bare youtu.be', 'https://youtu.be/'],
    ['broken url', 'https://'],
  ])('rejects %s', (_name, input) => {
    expect(parseYoutubeUrl(input)).toBeNull();
  });
});
