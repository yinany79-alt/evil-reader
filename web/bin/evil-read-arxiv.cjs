#!/usr/bin/env node

const { spawn } = require('child_process');
const path = require('path');

console.log('🚀 正在启动 evil-read-arxiv...\n');

// 自动打开浏览器
const openBrowser = () => {
  const url = 'http://localhost:3000';
  const start = (process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'start' : 'xdg-open');
  
  setTimeout(() => {
    require('child_process').exec(`${start} ${url}`, (err) => {
      if (err) console.log('请手动打开浏览器访问:', url);
    });
    console.log('✅ 服务已启动: http://localhost:3000');
    console.log('   首次使用请访问 http://localhost:3000/settings 配置 API Key\n');
  }, 3000);
};

// 启动 Next.js
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const child = spawn(npm, ['run', 'dev'], {
  cwd: path.join(__dirname, '..'),
  stdio: 'inherit',
  shell: true
});

child.on('error', (err) => {
  console.error('启动失败:', err.message);
  process.exit(1);
});

openBrowser();
