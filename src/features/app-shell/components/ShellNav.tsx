"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

import { LogoutButton } from "@/features/auth/components/LogoutButton";
import type { UserOut } from "@/lib/api-types";
import { Role, ROUTES } from "@/lib/constants";

import { navItemsFor, type NavItem } from "../nav-items";
import { NavIconGlyph } from "./NavIconGlyph";

const ROLE_LABELS: Record<Role, string> = { [Role.STUDENT]: "Student", [Role.PROFESSOR]: "Professor" };

const ITEM_CLASS =
  "flex min-h-9 items-center gap-3 rounded-md px-3 text-callout transition-colors " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus pointer-coarse:min-h-11 ";

function itemClass(current: boolean): string {
  return ITEM_CLASS + (current ? "bg-accent-soft font-semibold text-accent" : "text-foreground hover:bg-fill");
}

interface ShellNavProps {
  /** Null while the account loads: the menu comes from `role`, the account row is a placeholder. */
  user: UserOut | null;
  /** The menu to show: the account's role, or the page's area while the account loads. */
  role: Role | null;
  pathname: string;
  /** Called after any link is followed, so the phone menu can close. */
  onNavigate?: () => void;
}

/** The menu for the person's role, then their account (to Profile) and Log out. */
export function ShellNav({ user, role, pathname, onNavigate }: ShellNavProps) {
  const items = role ? navItemsFor(role) : [];
  const onProfile = pathname === ROUTES.PROFILE;

  return (
    <div className="flex flex-1 flex-col gap-6">
      <nav aria-label="Main">
        {/* Which item is current depends on the query (the dashboard's ?tab=), known only in the
            browser: until then, the path alone decides. */}
        <Suspense fallback={<NavList items={items} here={pathname} onNavigate={onNavigate} />}>
          <CurrentNavList items={items} pathname={pathname} onNavigate={onNavigate} />
        </Suspense>
      </nav>

      <div className="mt-auto flex flex-col gap-1 border-t border-line pt-4">
        {user ? (
          <Link
            href={ROUTES.PROFILE}
            onClick={onNavigate}
            aria-current={onProfile ? "page" : undefined}
            className={`${itemClass(onProfile)} py-2`}
          >
            <span
              aria-hidden="true"
              className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent text-footnote font-semibold text-accent-foreground"
            >
              {user.email.charAt(0).toUpperCase()}
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="truncate">{user.email}</span>
              <span className="text-caption font-normal text-muted">{ROLE_LABELS[user.role]} · Profile</span>
            </span>
          </Link>
        ) : (
          <div aria-hidden="true" className="flex items-center gap-3 px-3 py-2">
            <span className="size-8 rounded-full bg-fill motion-safe:animate-pulse" />
            <span className="h-3 w-32 rounded bg-fill motion-safe:animate-pulse" />
          </div>
        )}
        <LogoutButton className="px-1" />
      </div>
    </div>
  );
}

interface NavListProps {
  items: readonly NavItem[];
  onNavigate?: () => void;
}

function CurrentNavList({ pathname, ...list }: NavListProps & { pathname: string }) {
  const query = useSearchParams().toString();
  return <NavList {...list} here={query ? `${pathname}?${query}` : pathname} />;
}

/** The menu links. The one whose address is `here` is marked current. */
function NavList({ items, here, onNavigate }: NavListProps & { here: string }) {
  return (
    <ul className="flex flex-col gap-0.5">
      {items.map((item) => {
        const current = item.href === here;
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={current ? "page" : undefined}
              className={itemClass(current)}
            >
              <NavIconGlyph icon={item.icon} />
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
