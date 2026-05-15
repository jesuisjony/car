const fs = require('fs');
const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');
const path = require('path');

const projectRoot = __dirname;
const monorepoRoot = path.resolve(projectRoot, '..');

function resolveLinkedOrBunPackageRoot(packageName) {
  const linkedCandidates = [
    path.join(projectRoot, 'node_modules', packageName),
    path.join(monorepoRoot, 'node_modules', packageName),
  ];

  for (const candidatePath of linkedCandidates) {
    if (fs.existsSync(candidatePath)) {
      return candidatePath;
    }
  }

  const bunStorePath = path.join(monorepoRoot, 'node_modules', '.bun');

  if (!fs.existsSync(bunStorePath)) {
    return null;
  }

  const bunPackageDir = fs
    .readdirSync(bunStorePath)
    .find((dirName) => dirName.startsWith(`${packageName}@`));

  if (!bunPackageDir) {
    return null;
  }

  const packageRoot = path.join(bunStorePath, bunPackageDir, 'node_modules', packageName);

  return fs.existsSync(packageRoot) ? packageRoot : null;
}

const config = getDefaultConfig(projectRoot);

config.watchFolders = [monorepoRoot];
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(monorepoRoot, 'node_modules'),
];

config.resolver.extraNodeModules = {
  ...config.resolver.extraNodeModules,
  ...(resolveLinkedOrBunPackageRoot('react-native-css-interop')
    ? {
        'react-native-css-interop': resolveLinkedOrBunPackageRoot('react-native-css-interop'),
      }
    : {}),
  ...(resolveLinkedOrBunPackageRoot('react-native-worklets')
    ? {
        'react-native-worklets': resolveLinkedOrBunPackageRoot('react-native-worklets'),
      }
    : {}),
};

module.exports = withNativeWind(config, {
  input: path.join(projectRoot, 'global.css'),
  configPath: path.join(projectRoot, 'tailwind.config.ts'),
  disableTypeScriptGeneration: true,
});
