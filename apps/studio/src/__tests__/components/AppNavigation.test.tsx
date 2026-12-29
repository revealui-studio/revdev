import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Page } from '../../types';

const state = vi.hoisted(() => ({
  config: { intent: 'deploy', setupComplete: true },
  navigate: (_event: { event: string; id: number; payload: string }) => {},
}));

vi.mock('@tauri-apps/api/event', () => ({
  listen: async (_name: string, handler: typeof state.navigate) => {
    state.navigate = handler;
    return () => {};
  },
}));
vi.mock('../../hooks/use-settings', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../hooks/use-settings')>();
  const value = { settings: { theme: 'system', apiUrl: '', localMode: true } };
  return { ...actual, useSettings: () => value, useSettingsContext: () => value };
});
vi.mock('../../hooks/use-auth', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../hooks/use-auth')>()),
  useAuth: () => ({ loading: false, step: 'authenticated' }),
}));
vi.mock('../../hooks/use-license-provision', () => ({
  useLicenseProvision: () => ({ message: null }),
}));
vi.mock('../../hooks/use-config', () => ({
  useConfig: () => ({
    config: state.config,
    loading: false,
    error: null,
    reload: vi.fn(),
    setIntent: vi.fn(),
    updateConfig: vi.fn(),
  }),
}));
vi.mock('../../components/layout/AppShell', async () => {
  const { default: Sidebar } = await import('../../components/layout/Sidebar');
  return {
    default: ({
      currentPage,
      onNavigate,
      availablePages,
      children,
    }: {
      currentPage: Page;
      onNavigate: (page: Page) => void;
      availablePages?: readonly Page[];
      children: React.ReactNode;
    }) => (
      <div>
        <Sidebar
          currentPage={currentPage}
          onNavigate={onNavigate}
          availablePages={availablePages}
        />
        <main>{children}</main>
      </div>
    ),
  };
});
vi.mock('../../components/agent/AgentPanel', () => ({ default: () => <div>agent panel</div> }));
vi.mock('../../components/auth/LoginScreen', () => ({ default: () => <div>login</div> }));
vi.mock('../../components/dashboard/Dashboard', () => ({
  default: () => <div>dashboard panel</div>,
}));
vi.mock('../../components/dashboard/DeployDashboard', () => ({
  default: () => <div>deploy dashboard panel</div>,
}));
vi.mock('../../components/deploy/DeployWizard', () => ({
  default: () => <div>deploy wizard</div>,
}));
vi.mock('../../components/editor/CodeEditor', () => ({ default: () => <div>editor panel</div> }));
vi.mock('../../components/fleet/FleetMapPanel', () => ({ default: () => <div>fleet panel</div> }));
vi.mock('../../components/gallery/TileGallery', () => ({
  default: () => <div>gallery panel</div>,
}));
vi.mock('../../components/git/GitPanel', () => ({ default: () => <div>git panel</div> }));
vi.mock('../../components/inference/InferencePanel', () => ({
  default: () => <div>inference panel</div>,
}));
vi.mock('../../components/infrastructure/InfrastructurePanel', () => ({
  default: () => <div>infrastructure panel</div>,
}));
vi.mock('../../components/intent/IntentScreen', () => ({ default: () => <div>intent</div> }));
vi.mock('../../components/settings/SettingsPanel', () => ({
  default: () => <div>settings panel</div>,
}));
vi.mock('../../components/setup/SetupPage', () => ({ default: () => <div>setup panel</div> }));
vi.mock('../../components/setup/SetupWizard', () => ({ default: () => <div>setup wizard</div> }));
vi.mock('../../components/sync/SyncPanel', () => ({ default: () => <div>sync panel</div> }));
vi.mock('../../components/terminal/TerminalPanel', () => ({
  default: () => <div>terminal panel</div>,
}));
vi.mock('../../components/vault/VaultPanel', () => ({ default: () => <div>vault panel</div> }));

import App from '../../App';
import { getAvailablePages } from '../../components/layout/page-availability';

const LABELS: Record<string, string> = {
  dashboard: 'Dashboard',
  fleet: 'Fleet map',
  gallery: 'Launcher',
  agent: 'Agent',
  terminal: 'Terminal',
  vault: 'Vault',
  editor: 'Editor',
  git: 'Git',
  inference: 'Inference',
  sync: 'Sync',
  infrastructure: 'Infrastructure',
  setup: 'Setup',
  settings: 'Settings',
};

function navigate(page: string) {
  act(() => state.navigate({ event: 'navigate', id: 1, payload: page }));
}

beforeEach(() => {
  state.config = { intent: 'deploy', setupComplete: true };
});

describe('Studio navigation by workspace mode', () => {
  it('shows only Dashboard, Setup, and Settings in deploy mode', () => {
    render(<App />);
    const nav = screen.getByRole('navigation', { name: 'RevDev' });
    expect(within(nav).queryByText('Build')).not.toBeInTheDocument();
    fireEvent.click(within(nav).getByText('Configure'));
    for (const [page, label] of Object.entries(LABELS)) {
      if (['dashboard', 'setup', 'settings'].includes(page)) {
        expect(within(nav).getByText(label)).toBeInTheDocument();
      } else {
        expect(within(nav).queryByText(label)).not.toBeInTheDocument();
      }
    }
    fireEvent.click(within(nav).getByText('Settings'));
    expect(screen.getByRole('main')).toHaveTextContent('settings panel');
  });

  it('shows a fallback for unavailable tray navigation in deploy mode', () => {
    render(<App />);
    navigate('vault');
    expect(screen.getByRole('main')).toHaveTextContent('This page is not available');
    expect(screen.getByRole('main')).toHaveTextContent(
      'This page is only available in Develop mode.',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Go to dashboard' }));
    expect(screen.getByRole('main')).toHaveTextContent('deploy dashboard panel');
  });

  it('hides Inference until Develop setup is complete', () => {
    state.config = { intent: 'develop', setupComplete: false };
    const view = render(<App />);
    fireEvent.click(screen.getByText('Build'));
    expect(screen.queryByText('Inference')).not.toBeInTheDocument();
    expect(screen.getByText('Git')).toBeInTheDocument();

    navigate('inference');
    expect(screen.getByRole('main')).toHaveTextContent('This page is not available');
    fireEvent.click(screen.getByRole('button', { name: 'Open setup' }));
    expect(screen.getByRole('main')).toHaveTextContent('setup panel');

    state.config = { intent: 'develop', setupComplete: true };
    view.rerender(<App />);
    navigate('inference');
    expect(screen.getByRole('main')).toHaveTextContent('inference panel');
    expect(screen.getByText('Inference')).toBeInTheDocument();
  });

  it.each([
    ['deploy', true],
    ['develop', false],
    ['develop', true],
  ] as const)('renders content for every available page in %s (setup %s)', (intent, setupComplete) => {
    state.config = { intent, setupComplete };
    render(<App />);
    for (const page of getAvailablePages(intent, setupComplete)) {
      navigate(page);
      const main = screen.getByRole('main');
      expect(main.textContent).not.toBe('');
      expect(main).not.toHaveTextContent('This page is not available');
    }
    navigate('deploy');
    expect(screen.getByRole('main')).toHaveTextContent('This page is not available');
  });
});
