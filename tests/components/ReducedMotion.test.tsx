import { describe, it, expect, afterEach, vi } from 'vitest';
import { render } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import BeerBubbles from '../../src/components/BeerBubbles';

const mockReduced = (reduced: boolean) => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockImplementation((query: string) => ({
      matches: reduced && query.includes('prefers-reduced-motion'),
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }))
  );
};

afterEach(() => vi.unstubAllGlobals());

describe('prefers-reduced-motion (M5)', () => {
  it('BeerBubbles: bình thường có 35 bong bóng bay', () => {
    mockReduced(false);
    const { container } = render(<BeerBubbles />);
    expect(container.querySelectorAll('.animate-float-up')).toHaveLength(35);
  });

  it('BeerBubbles: giảm chuyển động thì không vẽ bong bóng', () => {
    mockReduced(true);
    const { container } = render(<BeerBubbles />);
    expect(container.querySelectorAll('.animate-float-up')).toHaveLength(0);
  });

  it('index.css tắt các hiệu ứng trang trí (bounce, pulse, rock) khi giảm chuyển động', () => {
    const css = readFileSync('src/index.css', 'utf8');
    const start = css.indexOf('@media (prefers-reduced-motion: reduce)');
    expect(start).toBeGreaterThan(-1);
    const block = css.slice(start);
    for (const sel of [
      '.animate-bounce',
      '.animate-pulse',
      '.animate-rock',
      '.animate-pulse-amber',
    ]) {
      expect(block).toContain(sel);
    }
    expect(block).toMatch(/animation:\s*none/);
  });
});
