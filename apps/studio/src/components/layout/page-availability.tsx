import type { Page } from '../../types';
import Button from '../adapters/Button';

const DEPLOY_PAGES: readonly Page[] = ['dashboard', 'setup', 'settings'];

const DEVELOP_SETUP_PAGES: readonly Page[] = [
  'dashboard',
  'fleet',
  'gallery',
  'vault',
  'infrastructure',
  'sync',
  'terminal',
  'git',
  'editor',
  'agent',
  'setup',
  'settings',
];

const DEVELOP_PAGES: readonly Page[] = [...DEVELOP_SETUP_PAGES, 'inference'];

/** Pages that App renders for the current workspace mode and setup state. */
export function getAvailablePages(
  intent: string | null | undefined,
  setupComplete: boolean,
): readonly Page[] {
  if (intent === 'deploy') return DEPLOY_PAGES;
  return setupComplete ? DEVELOP_PAGES : DEVELOP_SETUP_PAGES;
}

export function UnavailablePage({
  intent,
  onNavigate,
}: {
  intent: string | null | undefined;
  onNavigate: (page: Page) => void;
}) {
  const deploy = intent === 'deploy';
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 text-center text-sm">
      <h1 className="text-base font-semibold text-fg">This page is not available</h1>
      <p className="text-fg-muted">
        {deploy
          ? 'This page is only available in Develop mode.'
          : 'Finish setting up your workspace, or choose another page from the sidebar.'}
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <Button type="button" variant="primary" onClick={() => onNavigate('dashboard')}>
          Go to dashboard
        </Button>
        {!deploy && (
          <Button type="button" variant="secondary" onClick={() => onNavigate('setup')}>
            Open setup
          </Button>
        )}
      </div>
    </div>
  );
}
