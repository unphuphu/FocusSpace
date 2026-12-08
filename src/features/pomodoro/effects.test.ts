import { afterEach, describe, expect, it, vi } from 'vitest';
import { __resetChimeForTests, playChime, unlockAudio } from './chime';
import { notificationPermission, requestNotificationPermission, showNotification } from './notify';

function fakeAudio(state: AudioContextState = 'running') {
  const param = () => ({ setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() });
  const oscillators: Array<{
    start: ReturnType<typeof vi.fn>;
    frequency: ReturnType<typeof param>;
  }> = [];
  const resume = vi.fn(() => Promise.resolve());
  class Ctx {
    state = state;
    currentTime = 0;
    destination = {};
    resume = resume;
    createOscillator() {
      const o = { type: '', frequency: param(), connect: vi.fn(), start: vi.fn(), stop: vi.fn() };
      oscillators.push(o);
      return o;
    }
    createGain() {
      return { gain: param(), connect: vi.fn() };
    }
  }
  vi.stubGlobal('AudioContext', Ctx);
  return { oscillators, resume };
}

afterEach(() => {
  vi.unstubAllGlobals();
  __resetChimeForTests();
});

describe('chime', () => {
  it('plays two sine notes', () => {
    const { oscillators } = fakeAudio();
    playChime();
    expect(oscillators).toHaveLength(2);
    expect(oscillators.every((o) => o.start.mock.calls.length === 1)).toBe(true);
  });

  it('resumes a suspended context on unlock', () => {
    const { resume } = fakeAudio('suspended');
    unlockAudio();
    expect(resume).toHaveBeenCalled();
  });

  it('is a silent no-op without Web Audio', () => {
    vi.stubGlobal('AudioContext', undefined);
    expect(() => {
      playChime();
      unlockAudio();
    }).not.toThrow();
  });

  it('swallows constructor errors', () => {
    vi.stubGlobal(
      'AudioContext',
      class {
        constructor() {
          throw new Error('nope');
        }
      },
    );
    expect(() => playChime()).not.toThrow();
  });
});

function fakeNotification(
  permission: NotificationPermission,
  result: NotificationPermission = 'granted',
) {
  const created: Array<[string, NotificationOptions | undefined]> = [];
  class N {
    static permission = permission;
    static requestPermission = vi.fn(() => Promise.resolve(result));
    constructor(title: string, opts?: NotificationOptions) {
      created.push([title, opts]);
    }
  }
  vi.stubGlobal('Notification', N);
  return { created, N };
}

describe('notify', () => {
  it('reports unsupported when the API is missing', async () => {
    vi.stubGlobal('Notification', undefined);
    expect(notificationPermission()).toBe('unsupported');
    expect(await requestNotificationPermission()).toBe('unsupported');
    expect(showNotification('a', 'b')).toBe(false);
  });

  it('requests permission only from the default state', async () => {
    const { N } = fakeNotification('default', 'denied');
    expect(await requestNotificationPermission()).toBe('denied');
    expect(N.requestPermission).toHaveBeenCalledTimes(1);
    N.permission = 'granted';
    expect(await requestNotificationPermission()).toBe('granted');
    expect(N.requestPermission).toHaveBeenCalledTimes(1);
  });

  it('falls back to the current permission if the request throws', async () => {
    const { N } = fakeNotification('default');
    N.requestPermission = vi.fn(() => Promise.reject(new Error('x')));
    expect(await requestNotificationPermission()).toBe('default');
  });

  it('shows only when granted', () => {
    const { created, N } = fakeNotification('denied');
    expect(showNotification('Done', 'Next')).toBe(false);
    N.permission = 'granted';
    expect(showNotification('Done', 'Next')).toBe(true);
    expect(created[0]?.[0]).toBe('Done');
  });

  it('returns false when the constructor throws (e.g. Android)', () => {
    class Bad {
      static permission = 'granted';
      constructor() {
        throw new TypeError('Illegal constructor');
      }
    }
    vi.stubGlobal('Notification', Bad);
    expect(showNotification('a', 'b')).toBe(false);
  });
});
