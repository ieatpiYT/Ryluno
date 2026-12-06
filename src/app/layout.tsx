import type { Metadata } from 'next';
import './globals.css';
import './companion.css';
import './editorial.css';
export const metadata: Metadata = { title: 'Ryluno — Practice with perspective', description: 'A thoughtful space to track technical interview practice, plan your next session, and see your progress.' };
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="en"><body>{children}</body></html>; }
