'use client';

import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { cn } from '@/lib/utils';

type GoBackProps = {
  fallback?: string;
  label?: string;
  className?: string;
};

export function GoBack({
  fallback = '/games',
  label = 'Go back',
  className,
}: GoBackProps) {
  const router = useRouter();

  function handleClick() {
    if (window.history.length > 1) {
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
        'mb-4 inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground',
        className,
      )}
    >
      <ArrowLeft className="h-4 w-4" />
      {label}
    </button>
  );
}
