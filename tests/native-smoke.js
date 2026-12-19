const { app } = require('electron');

app.whenReady().then(() => {
  try {
    const koffi = require('koffi');
    if (typeof koffi.load !== 'function') {
      throw new Error('Koffi native API is unavailable');
    }
    console.log('Native smoke test passed: Koffi loaded inside Electron.');
    app.exit(0);
  } catch (error) {
    console.error('Native smoke test failed:', error);
    app.exit(1);
  }
});
