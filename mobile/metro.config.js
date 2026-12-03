const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// The native app intentionally reuses the repository's existing curriculum
// and exercise JSON files. Register the repository root as a watched folder
// so Metro can resolve those shared, read-only source assets.
config.watchFolders = [path.resolve(__dirname, '..')];

module.exports = config;
