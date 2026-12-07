// Копирует приложение в www/ перед сборкой APK: myhome.html -> index.html и фоновый скрипт
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const www = path.join(root, 'www');
fs.mkdirSync(path.join(www, 'runners'), { recursive: true });
fs.copyFileSync(path.join(root, '..', 'myhome.html'), path.join(www, 'index.html'));
fs.copyFileSync(path.join(root, 'runners', 'sync.js'), path.join(www, 'runners', 'sync.js'));
console.log('www/index.html <- myhome.html, www/runners/sync.js');
