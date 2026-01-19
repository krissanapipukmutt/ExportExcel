# SQL Server Export Utility

เว็บแอป Node.js + Express สำหรับดึงข้อมูลจาก Microsoft SQL Server แบบเลือกได้หลาย table/view ผ่าน UI เดียวกัน ผู้ใช้เลือก object ที่ต้องการ → ใส่ filter (ทุกคอลัมน์ที่ whitelist) → Preview → Export Excel

## สิ่งที่ต้องเตรียม
- Node.js 18+ และ npm
- เครื่องที่สามารถเชื่อมต่อ SQL Server ได้ (on-premise หรือ Azure SQL)

## เริ่มต้นใช้งาน
1. ติดตั้ง dependencies
   ```bash
   npm install
   ```
2. คัดลอกไฟล์ตั้งค่าและแก้ไขข้อมูลการเชื่อมต่อ
   ```bash
   cp .env.example .env
   # ปรับค่า DB_SERVER, DB_NAME, DB_USER, DB_PASSWORD เป็นต้น
   ```
3. ปรับ schema/ตัวกรองใน `src/config/reportConfig.js` ให้ตรงกับตารางของคุณ
4. เริ่มรันเซิร์ฟเวอร์พัฒนา
   ```bash
   npm run dev
   ```
   หรือรันโหมด production
   ```bash
   npm start
   ```
5. เปิดเบราเซอร์ที่ `http://localhost:3000` → ลงชื่อเข้าใช้ Azure AD → เลือก table/view จาก dropdown แล้วกด "Preview" หรือ "Download Excel"

## โครงสร้างสำคัญ
- `src/config/reportConfig.js` : เก็บ list ของ table/view ที่เปิดให้เลือก พร้อมรายการคอลัมน์และชนิดข้อมูลสำหรับสร้าง filter อัตโนมัติทุกคอลัมน์
- `src/db/pool.js` : สร้าง connection pool ไปยัง SQL Server ด้วยค่าจาก `.env`
- `src/utils/queryBuilder.js` : ประกอบคำสั่ง `SELECT` พร้อม `WHERE` จาก filter ที่กรอก พร้อม parameter ป้องกัน SQL injection
- `src/routes/exportRoutes.js` : REST endpoints `/api/data` (preview JSON) และ `/api/export` (ดาวน์โหลด Excel) พร้อม middleware ตรวจสอบ Azure AD JWT
- `src/middleware/azureAuth.js` : ตรวจสอบ token จาก Azure AD ทุกรายการ request (อนุญาตเฉพาะ UPN ที่เป็นตัวเลขตาม pattern)
- `public/index.html` : ฟอร์มกรองข้อมูล + ตาราง preview + หน้า Sign-in (MSAL.js) ฝั่ง frontend แบบ static

## การเพิ่ม Table / View ใหม่
เพิ่ม object ภายใต้ `reportSources` ใน `src/config/reportConfig.js`:
```js
{
  key: 'inventoryView',                 // slug ไม่ซ้ำ ใช้ใน query param
  label: 'Inventory Snapshot',          // แสดงใน dropdown
  description: 'MyApp.vwInventory',     // optional
  table: 'MyApp.vwInventory',           // table หรือ view
  limit: 10000,
  defaultOrder: 'SnapshotDate DESC',
  columns: [
    { expression: 'SnapshotDate', alias: 'snapshotDate', label: 'Snapshot', type: 'date', sqlType: sql.DateTime },
    { expression: 'Warehouse', alias: 'warehouse', label: 'Warehouse', type: 'text', sqlType: sql.NVarChar },
    { expression: 'Quantity', alias: 'quantity', label: 'Qty', type: 'number', sqlType: sql.Int }
  ]
}
```
ทุก column ใน `columns` จะถูกสร้าง filter ให้เอง (สามารถปิดได้ด้วย `filterable: false`). กำหนด `type` = `text | number | date` เพื่อสร้าง input ที่เหมาะสม และเลือก `sqlType` ให้ตรงกับชนิดข้อมูลจริงใน SQL Server

## การเชื่อม Azure AD
1. ลงทะเบียน App (SPA + Web/API) ใน Azure AD ของบริษัท แล้วสร้าง scope สำหรับ API (เช่น `api://<API_APP_ID>/Export.All`)
2. ตั้งค่า environment ใน `.env`:
   - `AZURE_AD_TENANT_ID` : tenant GUID
   - `AZURE_AD_CLIENT_ID` : client id ของ public client (frontend) หรือ API (ขึ้นกับการออก token)
   - `AZURE_AD_AUDIENCE` : Application ID URI ที่จะถูกใช้ตรวจสอบ token (เช่น `api://<API_APP_ID>`)
   - `AZURE_AD_API_SCOPE` : scope ที่ frontend ขอระหว่าง login (ตัวอย่าง `api://<API_APP_ID>/Export.All`)
   - `AZURE_AD_ALLOWED_UPN_PATTERN` : regex เพื่อจำกัดให้เฉพาะ account ตัวเลข เช่น `^\\d+@yourcompany\\.com$`
3. Frontend ใช้ MSAL.js (`loginPopup`) เพื่อดึง token และแนบ `Authorization: Bearer <token>` ให้ทุก API call
4. Backend ตรวจสอบ token ด้วย `jwks-rsa` + `jsonwebtoken` โดยใช้ public key จาก Azure AD และบังคับ pattern ที่กำหนด

## หมายเหตุด้านความปลอดภัย
- whitelist เฉพาะคอลัมน์และตัวกรองที่ต้องใช้เท่านั้น เพื่อป้องกันผู้ใช้ยิง query ใส่ column แปลกปลอม
- ถ้าต้องการ paging หรือปริมาณข้อมูลมาก เป็นไปได้ให้เพิ่ม `limit` หรือ implement pagination เพิ่มเติมใน `queryBuilder`

## ขั้นต่อไป
- ห่อ UI ด้วย framework ที่ต้องการ (React, Next.js ฯลฯ)
- เพิ่ม auth ก่อนเปิดให้ผู้ใช้งานจริง
- เขียน unit/integration test รอบ query builder หรือ service ที่เชื่อมฐานข้อมูล
