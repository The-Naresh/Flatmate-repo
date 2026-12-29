'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function PostRoomRedirectPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/my-listings?tab=add');
  }, [router]);
  return null;
}
