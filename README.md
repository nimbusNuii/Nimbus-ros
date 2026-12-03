# ครัวคล่อง · Nimbus ROS v2

ระบบหลังร้านสำหรับร้านอาหารขนาดเล็ก รองรับสินค้ารับมาขายไป ผลิตเอง และจัดชุดขาย หลายร้านแยกข้อมูลและสิทธิ์ผู้ใช้งาน

## เวอร์ชันใน repository

- `main`: ระบบเดิม Next.js / PostgreSQL / Prisma
- `v2`: ครัวคล่องรุ่นใหม่ ใช้ React / TypeScript / vinext, Cloudflare D1 / Drizzle และ R2
- นำเข้าจาก source commit `3fa811138978fe4b82743fa7dce8bea71ddf436b` หลังปรับ UI/UX และนำแนวสมุดประจำร้านที่เจ้าของอนุมัติมาใช้จริง
- เว็บปัจจุบัน: https://krua-ledger-siras.sunset-robin-3138.chatgpt.site/

Branch นี้เก็บโค้ดและ migration เท่านั้น ไม่รวมข้อมูลร้านจริง บิลแนบ ฐานข้อมูล local, secrets หรือ node_modules การเปลี่ยนมาใช้ v2 ไม่ได้ย้ายข้อมูล PostgreSQL ของระบบเดิมให้อัตโนมัติ

## ความสามารถ

- ขายแยก / จัดชุด ตัดส่วนประกอบและเก็บต้นทุน ณ เวลาขาย
- ซื้อเข้าเป็นแพ็กและหน่วยย่อย แนบบิล และถัวเฉลี่ยต้นทุน
- สูตรผลิต จำนวนรอบ และผลผลิตที่ได้จริง รวมของที่ซื้อเพิ่มเข้าสต็อกเดียวกัน
- ตรวจนับ ของเสีย รายจ่าย ต้นทุนแฝง และปิดยอดเงินสด / โอน
- รายงานตามวันหรือช่วงวันที่ ภาพรวมหลายร้าน และประวัติรายการ
- ใบเสร็จ 58/80 มม. บอร์ดครัว คิวพิมพ์ และทะเบียนลูกค้า
- สิทธิ์พนักงานรายร้าน สำรองและกู้คืนข้อมูล
- UI รองรับมือถือ แท็บเล็ต และคอมพิวเตอร์ พร้อมคู่มือในแอป

## เริ่มพัฒนาบนเครื่อง

ต้องมี Node.js >= 22.13.0 และ npm

```bash
git clone --branch v2 https://github.com/nimbusNuii/Nimbus-ros.git
cd Nimbus-ros
npm ci
npm run build
```

สำหรับฐานข้อมูล local ใหม่ ให้นำเข้า SQL **ครั้งเดียวตามลำดับ** จากโฟลเดอร์โปรเจกต์ (ไม่ใช่ฐานข้อมูล remote):

```bash
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_simple_nextwave.sql
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0001_green_wallflower.sql
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0002_fast_moon_knight.sql
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0003_smiling_jack_power.sql
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0004_volatile_mystique.sql
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0005_nervous_sunspot.sql
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0006_luxuriant_rocket_racer.sql
```

จากนั้นเปิด dev server:

```bash
npm run dev
```

เปิด http://127.0.0.1:5173/signin-with-chatgpt?return_to=/ เพื่อเข้าระบบจำลองบนเครื่อง แล้วเริ่มร้านว่างหรือเลือกข้อมูลตัวอย่างในแอป ห้ามนำ migration ชุดเดิมไปรันซ้ำกับฐานข้อมูลที่เตรียมไว้แล้ว

## ตรวจสอบโค้ด

```bash
node --test lib/domain.test.mjs lib/operations.test.mjs lib/commerce.test.mjs lib/production-plan.test.mjs
npx tsc --noEmit
npm run build
```

## การนำขึ้นระบบจริง

รุ่นปัจจุบันผูกการยืนยันตัวตนกับ ChatGPT Sites และใช้ D1 / R2 ของ Sites ไฟล์ `.openai/hosting.json` อ้างอิง Site เดิม ไม่ใช่ token และไม่ได้ให้สิทธิ์เข้าถึง Site จากการ clone repository

การ push ขึ้น GitHub อย่างเดียวไม่อัปเดตเว็บที่เผยแพร่ การนำไปโฮสต์เองต้องตั้งฐานข้อมูล พื้นที่เก็บบิล และระบบยืนยันตัวตนที่เชื่อถือได้ก่อน ห้ามเปิดให้ client กำหนด authentication headers เองในระบบจริง รายละเอียด platform อยู่ใน [STARTER-REFERENCE.md](STARTER-REFERENCE.md)

## เอกสารเพิ่มเติม

- [คู่มือการใช้งาน](คู่มือเริ่มต้น.txt)
- [งานประจำวันและหลายร้าน](OPERATIONS-GUIDE.txt)
- [ฐานข้อมูล ใบเสร็จ และบอร์ดครัว](RELATIONAL-AND-POS.txt)
- [ผลตรวจและการปรับ UI/UX](UX-REVIEW.txt)
- [แนวทางภาพ](STYLE-NOTES.txt)

การพิมพ์ปัจจุบันใช้หน้าต่างพิมพ์ของ browser / บันทึก PDF; การพิมพ์อัตโนมัติกับเครื่องจริงยังต้องตั้งค่าตามอุปกรณ์
