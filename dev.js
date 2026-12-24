const { spawn } = require('child_process');
const path = require('path');

console.log('🧚 Starting Cozy Cottage Kitchen App...');

// Start Backend
const backend = spawn('npm', ['run', 'dev'], {
  cwd: path.join(__dirname, 'backend'),
  stdio: 'inherit',
  shell: true
});

// Start Frontend
const frontend = spawn('npm', ['run', 'dev'], {
  cwd: path.join(__dirname, 'frontend'),
  stdio: 'inherit',
  shell: true
});

process.on('SIGINT', () => {
  console.log('\n🍃 Blowing out the hearth fire, closing the cottage gates...');
  backend.kill();
  frontend.kill();
  process.exit();
});
