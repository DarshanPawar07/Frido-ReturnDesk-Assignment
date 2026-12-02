import Link from "next/link";
import {
  PackageCheck,
  Headphones,
  ChevronRight,
} from "lucide-react";

export default function Header() {
  return (
    <header className="sticky top-0 z-30 border-b border-stone-200 bg-white">
      <div className="mx-auto flex h-17 max-w-350 items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
        <div className="flex min-w-0 items-center gap-5">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2.5"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent text-white">
              <PackageCheck size={20} strokeWidth={1.9} />
            </div>

            <div>
              <span className="block text-base font-semibold tracking-tight text-stone-900">
                ReturnDesk
              </span>

              <span className="hidden text-[11px] text-stone-500 sm:block">
                Support workspace
              </span>
            </div>
          </Link>

          <div className="hidden items-center gap-4 md:flex">
            <ChevronRight
              size={15}
              className="text-stone-300"
            />

            <Link
              href="/"
              className="text-sm font-medium text-stone-700 hover:text-accent"
            >
              Returns
            </Link>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="hidden text-right sm:block">
            <p className="text-sm font-medium text-stone-800">
              Support desk
            </p>

            <p className="text-xs text-stone-500">
              Agent workspace
            </p>
          </div>

          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-stone-200 bg-stone-50 text-stone-600">
            <Headphones size={17} strokeWidth={1.8} />
          </div>
        </div>
      </div>
    </header>
  );
}