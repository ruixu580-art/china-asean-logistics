import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "中国→东盟跨境物流报价查询",
  description: "查询中国至马来西亚、新加坡、越南、泰国、菲律宾的跨境物流运费与 HS 编码报关要求",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
