const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
const defaults = config.resolver.blockList ?? [];
config.resolver.blockList = [
  ...[defaults].flat(),
  /[/\\]prototip[/\\]figma-make[/\\].*/,
];

module.exports = config;
