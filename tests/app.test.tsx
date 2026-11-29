import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App';
import { clearActiveSession, replaceAllSessions } from '../src/storage';

describe('JapaTapa integration flows', () => {
  beforeEach(async () => {
    await clearActiveSession();
    await replaceAllSessions([]);
  });

  it('renders homepage with signature, script switching, manual tap with debounce, and Vardhana extension flow', async () => {
    const user = userEvent.setup();
    let fakeNow = 1000;
    const nowSpy = vi.spyOn(performance, 'now').mockImplementation(() => fakeNow);

    try {
      render(<App />);

      // Footer signature + GitHub hyperlink check
      const footerLink = screen.getByRole('link', { name: 'made by SuBhAm Dhar' });
      expect(footerLink).toBeInTheDocument();
      expect(footerLink).toHaveAttribute('href', 'https://github.com/SuBhAm6G');

      // Ensure no generic bottom navigation bar exists
      expect(screen.queryByRole('navigation', { name: /bottom/i })).not.toBeInTheDocument();

      // Script switching: IAST -> Devanagari -> Bangla
      expect(screen.getByText('Kṛṣṇāya Vāsudevāya')).toBeInTheDocument();
      await user.click(screen.getByRole('radio', { name: 'देवनागरी' }));
      expect(screen.getByText('कृष्णाय वासुदेवाय')).toBeInTheDocument();
      await user.click(screen.getByRole('radio', { name: 'বাংলা' }));
      expect(screen.getByText('কৃষ্ণায় বাসুদেবায়')).toBeInTheDocument();

      // Select quick target 3 and start session
      await user.click(screen.getByRole('button', { name: '3' }));
      await user.click(screen.getByRole('button', { name: /Begin Practice/i }));

      const counterBtn = screen.getByRole('button', { name: /Count chant\./i });

      // First tap at t=1200ms -> 1 of 3
      fakeNow = 1200;
      await user.click(counterBtn);
      // Accidental double-tap 50ms later -> debounced
      fakeNow = 1250;
      await user.click(counterBtn);
      expect(
        screen.getByRole('button', { name: /Count chant\. 1 of 3 completed/i }),
      ).toBeInTheDocument();

      // Spaced taps >= 180ms later -> 2 of 3, then 3 of 3
      fakeNow = 1500;
      await user.click(counterBtn);
      fakeNow = 1750;
      await user.click(counterBtn);

      // Vardhana modal opens on completion
      const dialog = await screen.findByRole('dialog');
      expect(within(dialog).getByText('Session Goal Complete')).toBeInTheDocument();

      // Extend Session (+3)
      await user.click(within(dialog).getByRole('button', { name: '+3' }));
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

      // Tap 3 more times to finish 6/6
      const counterBtnAfter = screen.getByRole('button', { name: /Count chant\./i });
      fakeNow = 2000;
      await user.click(counterBtnAfter);
      fakeNow = 2250;
      await user.click(counterBtnAfter);
      fakeNow = 2500;
      await user.click(counterBtnAfter);

      const dialogAgain = await screen.findByRole('dialog');
      await user.click(within(dialogAgain).getByRole('button', { name: /Finish & Save Session/i }));

      expect(await screen.findByText(/Saved 6 chants/i)).toBeInTheDocument();

      // Open Vayu sidebar and navigate to Practice Log (Sadhana Patra)
      await user.click(screen.getByRole('button', { name: /Open navigation menu/i }));
      await user.click(screen.getByRole('button', { name: /Practice Log/i }));

      expect(await screen.findByText('+3 Vardhana')).toBeInTheDocument();
    } finally {
      nowSpy.mockRestore();
    }
  });

  it('supports Auto Flow (Pravaha) increment and Gayatri preview switching', async () => {
    const user = userEvent.setup();

    let fakeNow = 1000;
    const nowSpy = vi.spyOn(performance, 'now').mockImplementation(() => fakeNow);

    const callbacks = new Map<number, FrameRequestCallback>();
    let nextId = 1;
    const rafSpy = vi
      .spyOn(window, 'requestAnimationFrame')
      .mockImplementation((cb: FrameRequestCallback) => {
        const id = nextId++;
        callbacks.set(id, cb);
        return id;
      });
    const cancelSpy = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id: number) => {
      callbacks.delete(id);
    });

    try {
      render(<App />);

      // Select Brisk (Druta: 5400ms) and target 3 (Auto Flow Pravaha is active by default)
      await user.click(screen.getByRole('button', { name: '3' }));
      await user.click(screen.getByRole('button', { name: /Brisk/i }));
      await user.click(screen.getByRole('button', { name: /Begin Practice/i }));

      // Step through frames covering > 5400ms (with 200ms steps < 250ms clamp)
      for (let i = 0; i < 29; i += 1) {
        fakeNow += 200;
        const pending = Array.from(callbacks.values());
        callbacks.clear();
        act(() => {
          for (const cb of pending) {
            cb(fakeNow);
          }
        });
      }

      // At least 1 full chant should have completed automatically in default Auto mode
      expect(
        screen.getByRole('button', { name: /Count chant\. 1 of 3 completed/i }),
      ).toBeInTheDocument();

      // Switch between Auto and Manual mode mid-session using the mode toggle button
      const modeToggle = screen.getByRole('button', { name: /Counting mode: Auto/i });
      await user.click(modeToggle);
      expect(
        screen.getByRole('button', { name: /Counting mode: Manual/i }),
      ).toBeInTheDocument();

      // Switch to Gayatri Mantra preview via sidebar and verify Esc closes sidebar cleanly
      await user.click(screen.getByRole('button', { name: /Open navigation menu/i }));
      fireEvent.keyDown(document, { key: 'Escape' });
      expect(screen.queryByRole('dialog', { name: /JapaTapa Navigation/i })).not.toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /Open navigation menu/i }));
      await user.click(screen.getByRole('button', { name: /Gayatri Mantra/i }));

      expect(await screen.findByText(/Pratishtha in progress/i)).toBeInTheDocument();
      await user.click(
        screen.getByRole('button', { name: /Return to Krishna Klesha Nashaya/i }),
      );

      // Returning after interrupting active session initiates Resume Unfinished Practice
      expect(await screen.findByText(/Resume Unfinished Practice/i)).toBeInTheDocument();
      expect(screen.getByText(/1\/3 chants/i)).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: /Resume Session/i }));
      expect(
        screen.getByRole('button', { name: /Count chant\. 1 of 3 completed/i }),
      ).toBeInTheDocument();
    } finally {
      nowSpy.mockRestore();
      rafSpy.mockRestore();
      cancelSpy.mockRestore();
    }
  });

  it('keeps Auto off Celestial mode and triggers soothing celebration graphics when Celestial mode is opted in', async () => {
    const user = userEvent.setup();
    let fakeNow = 1000;
    const nowSpy = vi.spyOn(performance, 'now').mockImplementation(() => fakeNow);

    try {
      const { container } = render(<App />);

      // Auto mode must never enable enhanced effects
      const rootEl = container.querySelector('[data-enhanced-effects]');
      expect(rootEl).toHaveAttribute('data-enhanced-effects', 'false');

      // Opt into Liquid Glass (High-End Devices) manually via Settings
      await user.click(screen.getByRole('button', { name: /Open navigation menu/i }));
      await user.click(screen.getByRole('button', { name: /Settings/i }));
      await user.selectOptions(
        screen.getByLabelText(/Glass Quality & Performance Mode/i),
        'enhanced',
      );
      expect(rootEl).toHaveAttribute('data-enhanced-effects', 'true');
      expect(screen.getByTestId('liquid-ambient-backdrop')).toBeInTheDocument();

      // Return to Practice, start a 3-chant session, verify Dhyana vignette & soothing completion celebration
      await user.click(screen.getByRole('button', { name: /Back to Practice/i }));
      await user.click(screen.getByRole('button', { name: '3' }));
      await user.click(screen.getByRole('button', { name: /Begin Practice/i }));

      expect(screen.getByTestId('dhyana-vignette')).toBeInTheDocument();

      const btn = screen.getByRole('button', { name: /Count chant\./i });
      fakeNow = 1300;
      await user.click(btn);
      fakeNow = 1600;
      await user.click(btn);
      fakeNow = 1900;
      await user.click(btn);

      expect(await screen.findByTestId('celestial-celebration')).toBeInTheDocument();
    } finally {
      nowSpy.mockRestore();
    }
  });
});
