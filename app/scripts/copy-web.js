// Копирует единственный файл приложения в www/index.html перед сборкой APK
const fs = require('fs'), path = require('path');
const src = path.join(__dirname, '..', '..', 'myhome.html');
const dst = path.join(__dirname, '..', 'www', 'index.html');
fs.mkdirSync(path.dirname(dst), { recursive: true });
fs.copyFileSync(src, dst);
console.log('www/index.html <- myhome.html');
