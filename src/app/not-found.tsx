import Link from "next/link";
import { EmptyState } from "@/components/ui";
import { buttonVariants } from "@/components/ui/button";
export default function NotFound() {
  return <main className="p-6"><EmptyState title="Page not found" hint="This address does not match any page."><Link href="/" className={buttonVariants()}>Go to home</Link></EmptyState></main>;
}
