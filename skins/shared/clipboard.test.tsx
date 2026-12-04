// @vitest-environment happy-dom
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { COPIED_MS, useCopy } from './clipboard';

let root: HTMLDivElement;
let doCopy: (key: 'a' | 'b', text: string) => Promise<void>;
const writeText = vi.fn<(t: string) => Promise<void>>();

function Probe() {
  const [copied, copyText] = useCopy<'a' | 'b'>();
  doCopy = copyText;
  return <p>{copied ?? 'none'}</p>;
}

beforeEach(() => {
  vi.useFakeTimers();
  writeText.mockReset().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  root = document.createElement('div');
  document.body.appendChild(root);
  act(() => {
    render(<Probe />, root);
  });
});

afterEach(() => {
  act(() => {
    render(null, root);
  });
  root.remove();
  vi.useRealTimers();
});

describe('useCopy (B31)', () => {
  it('writes the text, flags the key, then clears it after COPIED_MS', async () => {
    await act(() => doCopy('a', 'hello'));
    expect(writeText).toHaveBeenCalledWith('hello');
    expect(root.textContent).toBe('a');
    act(() => {
      vi.advanceTimersByTime(COPIED_MS - 1);
    });
    expect(root.textContent).toBe('a');
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(root.textContent).toBe('none');
  });

  it('a second copy replaces the first and restarts the timer', async () => {
    await act(() => doCopy('a', 'x'));
    act(() => {
      vi.advanceTimersByTime(COPIED_MS / 2);
    });
    await act(() => doCopy('b', 'y'));
    act(() => {
      vi.advanceTimersByTime(COPIED_MS / 2 + 1);
    });
    expect(root.textContent).toBe('b');
  });

  it('ignores a blocked clipboard', async () => {
    writeText.mockRejectedValue(new Error('blocked'));
    await act(() => doCopy('a', 'x'));
    expect(root.textContent).toBe('none');
  });

  it('clears the pending timer on unmount', async () => {
    await act(() => doCopy('a', 'x'));
    expect(vi.getTimerCount()).toBe(1);
    act(() => {
      render(null, root);
    });
    expect(vi.getTimerCount()).toBe(0);
  });
});
