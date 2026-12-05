// Runs `node --test` with the ambient native-build override variables removed.
// `pnpm run` injects npm_config_node_gyp (its bundled node-gyp) into script
// environments, and produceRuntimeArtifact refuses to start when any of these
// keys is present. This wrapper clears exactly the keys that guard refuses and
// leaves the guard itself unchanged. The pattern must stay identical to the one
// in runtime-artifact.mjs; runtime-artifact.node-test.mjs asserts that it is.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const AMBIENT_NATIVE_BUILD_OVERRIDE =
  /^(NODE_OPTIONS|NODE_PATH|BASH_ENV|ENV|LD_PRELOAD|LD_LIBRARY_PATH|PYTHONPATH|PYTHONHOME|CC|CXX|CFLAGS|CXXFLAGS|LDFLAGS|npm_config_(?:node_gyp|target|arch|nodedir|devdir|dist_?url|tarball|python|ensure|script_shell|userconfig|globalconfig)|npm_package_config_node_gyp.*)$/i;

export function cleanEnv(env) {
  return Object.fromEntries(
    Object.entries(env).filter(([key]) => !AMBIENT_NATIVE_BUILD_OVERRIDE.test(key)),
  );
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const files = process.argv.slice(2);
  if (files.length === 0) {
    console.error('Usage: run-clean-node-test.mjs TEST_FILE...');
    process.exit(2);
  }
  const result = spawnSync(process.execPath, ['--test', ...files], {
    env: cleanEnv(process.env),
    stdio: 'inherit',
  });
  if (result.error) {
    console.error(result.error.message);
    process.exit(1);
  }
  process.exit(result.status ?? 1);
}
