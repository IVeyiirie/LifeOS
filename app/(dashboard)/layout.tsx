export default function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b px-6 py-4">
        <p className="text-sm font-medium text-muted-foreground">Life OS</p>
      </header>
      <div className="flex flex-1 flex-col p-6">{children}</div>
    </div>
  );
}
