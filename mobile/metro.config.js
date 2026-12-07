// Metro bundles the app. The code shared with the web app lives outside this folder,
// in ../shared, so Metro has to watch it too. Imported as '@shared/...' (see tsconfig.json).
const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.watchFolders = [...(config.watchFolders || []), path.resolve(__dirname, '../shared')];

module.exports = config;
