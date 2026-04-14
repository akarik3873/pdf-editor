require('dotenv').config({ path: require('path').resolve(__dirname, '..', '.env') });
const { createApp } = require('./app');

const app = createApp();
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`pdf-editor server listening on http://localhost:${PORT}`);
});
