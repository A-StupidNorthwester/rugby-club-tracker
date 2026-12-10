import { Barlow, Barlow_Condensed } from 'next/font/google';
import './globals.css';

const body = Barlow({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-body' });
const head = Barlow_Condensed({ subsets: ['latin'], weight: ['600', '700'], variable: '--font-head' });

export const metadata = {
  title: 'Rugby club tracker',
  description: 'Weekly schedule of practice, class and work, plus fitness goals by rugby position, for college club rugby players.'
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${body.variable} ${head.variable}`}>
      <body>{children}</body>
    </html>
  );
}
