module.exports = function (api) {
  api.cache(true);
  return {
    // NativeWind v4 only needs `jsxImportSource` on the Expo preset.
    // Do NOT add `nativewind/babel` — it pulls in react-native-css-interop's
    // babel file which hardcodes `react-native-worklets/plugin` (reanimated 4+),
    // and breaks release builds on reanimated 3.
    presets: [['babel-preset-expo', { jsxImportSource: 'nativewind' }]],
    plugins: [
      process.env.NODE_ENV === 'production' && 'transform-remove-console',
      // babel-preset-expo auto-adds react-native-reanimated/plugin when the package is
      // installed, so we don't list it here.
    ].filter(Boolean),
  };
};
