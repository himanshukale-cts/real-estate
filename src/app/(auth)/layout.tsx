import Link from "next/link";
import { siteConfig } from "@/config/site";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="mx-auto w-full max-w-md px-4 pt-10">
        <Link href="/" className="font-display text-xl font-semibold">{siteConfig.name}</Link>
      </header>
      <main id="main" className="mx-auto w-full max-w-md flex-1 px-4 py-8">
        {children}
      </main>
    </div>
  );
}
