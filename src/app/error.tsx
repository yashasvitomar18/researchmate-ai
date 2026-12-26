"use client";
import { Button } from "@/components/ui/button";
export default function Error({ reset }: { reset: () => void }) {
  return <main role="alert" className="p-10"><h1 className="mb-4 text-3xl">This page could not load</h1><Button onClick={reset}>Try again</Button></main>;
}
