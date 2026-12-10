'use client';

import Link from 'next/link';
import Image from 'next/image';
import Logo from "@/assets/logo.svg"

export function NavBar() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-black backdrop-blur-md print:hidden">
      <div className="mx-auto flex py-4 max-w-md items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2">
          <Image src={Logo} alt={'logo'} width={48}/>
        </Link>

<p className='block text-green-500'> <span className=' text-2xl'>Games</span>
<p className='block -mt-2 uppercase text-[10px]'>Center</p>
</p>


      </div>
    </header>
  );
}
