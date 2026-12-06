'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Users} from 'lucide-react';
import { cn } from '@/lib/utils';
import Image from 'next/image';
import Logo from "@/assets/logo.svg"

export function NavBar() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-black backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-md items-center justify-between px-4">
        <Link href="/games" className="flex items-center gap-2">
          <Image src={Logo} alt={'logo'} width={40}/>
        </Link>

      </div>
    </header>
  );
}
