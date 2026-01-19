require('dotenv').config();
const express = require('express');
const path = require('path');
const exportRoutes = require('./routes/exportRoutes');
const { publicConfig } = require('./config/reportConfig');

const app = express();
app.use(express.json());

const buildAuthConfig = () => {
  const tenantId = process.env.AZURE_AD_TENANT_ID || '';
  const clientId = process.env.AZURE_AD_CLIENT_ID || '';
  const authority =
    process.env.AZURE_AD_AUTHORITY || (tenantId ? `https://login.microsoftonline.com/${tenantId}` : '');
  const scope =
    process.env.AZURE_AD_API_SCOPE ||
    (process.env.AZURE_AD_AUDIENCE ? `${process.env.AZURE_AD_AUDIENCE}/.default` : '');

  return {
    tenantId,
    clientId,
    authority,
    scope
  };
};

app.get('/api/report-config', (req, res) => {
  res.json(publicConfig);
});

app.get('/api/auth-config', (req, res) => {
  res.json(buildAuthConfig());
});

app.use('/api', exportRoutes);
app.use(express.static(path.join(__dirname, '../public')));

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`Export service running on http://localhost:${port}`);
});
