const { withProjectBuildGradle, withSettingsGradle } = require('@expo/config-plugins');

const DIDIT_MAVEN_REPO =
  'https://raw.githubusercontent.com/didit-protocol/sdk-android/main/repository';

const scopedDiditRepository = `maven {
            url "${DIDIT_MAVEN_REPO}"
            content {
                includeGroup "me.didit"
            }
        }`;

function scopeDiditRepository(contents) {
  const repositoryPattern = new RegExp(
    `maven\\s*\\{\\s*url\\s+["']${DIDIT_MAVEN_REPO.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["']\\s*\\}`,
    'g',
  );

  return contents.replace(repositoryPattern, scopedDiditRepository);
}

function withScopedAndroidMavenRepositories(config) {
  config = withProjectBuildGradle(config, (mod) => {
    mod.modResults.contents = scopeDiditRepository(mod.modResults.contents);
    return mod;
  });

  config = withSettingsGradle(config, (mod) => {
    mod.modResults.contents = scopeDiditRepository(mod.modResults.contents);
    return mod;
  });

  return config;
}

module.exports = withScopedAndroidMavenRepositories;
