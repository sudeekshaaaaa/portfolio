import "./globals.css";

export const metadata = {
  title: "S Sudeeksha — Magazine Portfolio",
  description: "S Sudeeksha — B.Tech student in Electrical & Computer Science Engineering at VIT Vellore. Portfolio showcasing projects, skills, and achievements.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
