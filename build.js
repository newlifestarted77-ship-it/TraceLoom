'use strict';
const {readFileSync, writeFileSync, mkdirSync} = require('node:fs');
const {join} = require('node:path');
const {createHash} = require('node:crypto');

// Create a single offline HTML document without allowing arbitrary inline code.
const read = file => readFileSync(join(__dirname, file), 'utf8').replace(/\r\n/g, '\n');
const hash = text => "'sha256-" + createHash('sha256').update(text).digest('base64') + "'";

function build() {
  const css = read('style.css');
  const js = ['model.js','demo.js','app.js'].map(read).join('\n;\n');
  const html = read('index.html')
    .replace("style-src 'self'", 'style-src ' + hash(css))
    .replace("script-src 'self'", 'script-src ' + hash(js))
    .replace(/<link rel="stylesheet" href="style\.css(?:\?[^"]*)?">/, () => '<style>' + css + '</style>')
    .replace(/\s*<script defer src="[^"]+"><\/script>/g, '')
    .replace('</body>', () => '<script>' + js + '</script>\n</body>');
  if (/<script [^>]*src=|<link rel="stylesheet"/.test(html)) throw Error('Unexpected external dependency');
  return html;
}

if (require.main === module) {
  const output = join(__dirname, 'dist');
  mkdirSync(output, {recursive:true});
  writeFileSync(join(output,'TraceLoom.html'), build());
  console.log('Created dist/TraceLoom.html');
}
module.exports = build;
