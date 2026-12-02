import type { Metadata } from 'next';
import './globals.css';
import './polish.css';
import './ledger.css';
import './production.css';
export const metadata: Metadata = { title: 'ครัวคล่อง · หลังร้านของเรา', description: 'จัดการของรับมาขาย หมูปิ้ง ข้าวเหนียว และชุดขายในที่เดียว' };
export default function RootLayout({children}:Readonly<{children:React.ReactNode}>){return <html lang="th"><body>{children}</body></html>}
