import { useEffect } from 'react';
import { Wallet } from 'lucide-react';

export function SplashScreen({ onFinished }: { onFinished: () => void }) {
  useEffect(() => {
    const timer = window.setTimeout(onFinished, 350);
    return () => window.clearTimeout(timer);
  }, [onFinished]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center gap-3 bg-white dark:bg-neutral-950 text-2xl font-semibold">
      <Wallet size={32} strokeWidth={1.5} /> KantongKu
    </div>
  );
}
