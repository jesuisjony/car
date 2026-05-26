const { createRunOncePlugin, withPodfile } = require('@expo/config-plugins');
const { mergeContents } = require('@expo/config-plugins/build/utils/generateCode');

/**
 * Pin the native Didit iOS SDK to a 3.6.x release.
 *
 * DiditSDK is not on the CocoaPods trunk; the RN SDK's Expo plugin injects a
 * `pod …, :podspec => …` block (tag `didit-sdk-react-native-pod`). The upstream
 * URL points at sdk-ios `main`, which is now 4.x with different subspecs and does
 * not satisfy SdkReactNative's `DiditSDK (~> 3.6)` dependency.
 *
 * List this plugin *before* `@didit-protocol/sdk-react-native` in app.config plugins.
 * Expo runs outer withPodfile mods first; that ordering makes Didit inject its block,
 * then this plugin rewrites it via the shared mergeContents tag.
 */
const DIDIT_RN_POD_BLOCK_TAG = 'didit-sdk-react-native-pod';
const PINNED_DIDIT_IOS_TAG = '3.6.2';
const PINNED_PODSPEC_URL = `https://raw.githubusercontent.com/didit-protocol/sdk-ios/${PINNED_DIDIT_IOS_TAG}/DiditSDK.podspec`;

function withDiditIosPodspecPin(config) {
  return withPodfile(config, (mod) => {
    const isExpoPodfile = mod.modResults.contents.includes('use_expo_modules!');
    const newSrc = [
      "didit_sdk_ios_nfc_enabled = ENV.fetch('DIDIT_SDK_IOS_NFC_ENABLED', " +
        (isExpoPodfile ? "podfile_properties.fetch('didit.iosNfcEnabled', 'true')" : "'true'") +
        ").downcase != 'false'",
      "didit_sdk_ios_pod = didit_sdk_ios_nfc_enabled ? 'DiditSDK' : 'DiditSDK/Core'",
      `pod didit_sdk_ios_pod, :podspec => '${PINNED_PODSPEC_URL}'`,
    ].join('\n');

    const result = mergeContents({
      tag: DIDIT_RN_POD_BLOCK_TAG,
      src: mod.modResults.contents,
      newSrc,
      anchor: isExpoPodfile ? /use_expo_modules!/ : /target\s+'.+'\s+do/,
      offset: 1,
      comment: '#',
    });

    if (result.didMerge || result.didClear) {
      mod.modResults.contents = result.contents;
    }

    return mod;
  });
}

module.exports = createRunOncePlugin(withDiditIosPodspecPin, 'with-didit-ios-podspec-pin', '1.0.0');
