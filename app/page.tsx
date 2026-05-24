import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center p-6">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Life OS</CardTitle>
          <CardDescription>
            Phase 1 foundation — Next.js, Tailwind, and Shadcn UI are ready.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Hello World</p>
        </CardContent>
        <CardFooter>
          <Button render={<Link href="/dashboard" />}>Go to dashboard</Button>
        </CardFooter>
      </Card>
    </main>
  );
}
