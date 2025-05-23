import type {Metadata} from 'next';
import { Inter, Roboto_Mono } from 'next/font/google'; // Changed to Inter and Roboto_Mono
import './globals.css';
import { Toaster } from "@/components/ui/toaster";

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans', // Using a general variable name
});

const roboto_mono = Roboto_Mono({
  subsets: ['latin'],
  variable: '--font-mono', // Using a general variable name
});

export const metadata: Metadata = {
  title: 'SnippetFlow - AI Powered Code Snippets',
  description: 'Generate, improve, and manage code snippets with AI.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} ${roboto_mono.variable} antialiased font-sans`}>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
