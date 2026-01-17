require('dotenv').config();
const express = require('express');
const path = require('path');
const exportRoutes = require('./routes/exportRoutes');
const { publicConfig } = require('./config/reportConfig');

const app = express();
app.use(express.json());

app.get('/api/report-config', (req, res) => {
  res.json(publicConfig);
});

app.use('/api', exportRoutes);
app.use(express.static(path.join(__dirname, '../public')));

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`Export service running on http://localhost:${port}`);
});
