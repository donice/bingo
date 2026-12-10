"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

type GoBackProps = {
  fallback?: string;
  label?: string;
  className?: string;
  directLink?: string;
};

export function GoBack({
  fallback = "/",
  label = "Go back",
  className,
  directLink,
}: GoBackProps) {
  const router = useRouter();

  function handleClick() {
    if (directLink) {
      router.push(directLink);
    } else if (window.history.length > 1) {
      router.back();
    } else {
      router.push(fallback);
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className={cn(
        "mb-4 inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground",
        className,
      )}
    >
      <ArrowLeft className="h-4 w-4" />
      {label}
    </button>
  );
}
