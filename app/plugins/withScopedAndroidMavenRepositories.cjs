const { withProjectBuildGradle, withSettingsGradle } = require('@expo/config-plugins');

const DIDIT_MAVEN_REPO =
  'https://raw.githubusercontent.com/didit-protocol/sdk-android/main/repository';

/**
 * Scoped Didit Maven repository declaration.
 * Prevents pulling the entire Didit repo (which can cause version conflicts with other libs).
 */
const scopedDiditRepository = `maven {
            url "${DIDIT_MAVEN_REPO}"
            content {
                includeGroup "me.didit"
            }
        }`;

/**
 * Best-effort transform to scope the Didit Maven repository.
 *
 * Strategy:
 * 1. Try to replace any broad `maven { url "..." }` declaration with the scoped version
 *    (tolerates some whitespace and newlines inside the block).
 * 2. If no replacement occurred but the broad URL is still present, append the scoped
 *    declaration as a fallback (with a warning). This prevents silent build breakage
 *    when the generated Gradle changes between Expo / Didit SDK versions.
 */
function scopeDiditRepository(contents) {
  const escapedRepo = DIDIT_MAVEN_REPO.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  // More tolerant pattern: allow newlines and other content inside the maven { ... } block
  const broadPattern = new RegExp(`maven\\s*\\{[^}]*url\\s+["']${escapedRepo}["'][^}]*\\}`, 'gi');

  const replaced = contents.replace(broadPattern, scopedDiditRepository);

  if (replaced !== contents) {
    return replaced;
  }

  // Fallback: broad repo still present → append scoped declaration
  if (contents.includes(DIDIT_MAVEN_REPO)) {
    console.warn(
      '[withScopedAndroidMavenRepositories] Could not replace broad Didit Maven declaration via regex. Appending scoped version as fallback. ' +
        'This may indicate a change in how Expo generates build.gradle/settings.gradle. ' +
        'Consider updating or hardening this plugin.',
    );
    // Append at the end (Gradle will use the more specific content filter from the appended block)
    return contents + '\n\n' + scopedDiditRepository;
  }

  return contents;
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
