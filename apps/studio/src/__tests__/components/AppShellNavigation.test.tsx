import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../../hooks/use-status', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../hooks/use-status')>()),
  useStatus: () => ({ system: null, mount: null, loading: false, error: null, refresh: vi.fn() }),
}));
vi.mock('../../components/layout/DegradedBanner', () => ({ default: () => null }));
vi.mock('../../components/layout/StatusBar', () => ({ default: () => null }));

import AppShell from '../../components/layout/AppShell';
import { getAvailablePages } from '../../components/layout/page-availability';

describe('AppShell navigation', () => {
  it('filters both the desktop sidebar and the narrow-screen menu', () => {
    render(
      <AppShell
        currentPage="dashboard"
        onNavigate={vi.fn()}
        availablePages={getAvailablePages('deploy', true)}
      >
        <div>Content</div>
      </AppShell>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Open menu' }));
    const navs = screen.getAllByRole('navigation', { name: 'RevDev' });
    expect(navs).toHaveLength(2);
    for (const nav of navs) {
      expect(within(nav).getByText('Dashboard')).toBeInTheDocument();
      expect(within(nav).queryByText('Vault')).not.toBeInTheDocument();
      expect(within(nav).queryByText('Build')).not.toBeInTheDocument();
    }
  });
});
