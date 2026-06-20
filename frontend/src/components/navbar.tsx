'use client';

import { VirusIcon } from '@/components/icons';
import { siteConfig } from '@/config/site';
import {
  Navbar as HeroUINavbar,
  Link,
  NavbarBrand,
  NavbarContent,
  NavbarItem,
  NavbarMenu,
  NavbarMenuItem,
  NavbarMenuToggle,
} from '@heroui/react';
import clsx from 'clsx';
import NextLink from 'next/link';
import { usePathname } from 'next/navigation';

function isActive(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(`${href}/`);
}

export const Navbar = () => {
  const pathname = usePathname();

  return (
    <HeroUINavbar
      maxWidth="full"
      position="sticky"
      isBordered
      classNames={{
        base: 'border-b-2 border-[var(--fd-hairline)] bg-[var(--fd-paper)]',
        // Match the page content container exactly (max-w-7xl + px-5, centered),
        // so the navbar and page contents share identical left/right edges at
        // any root font-size.
        wrapper: 'max-w-7xl mx-auto px-5',
      }}
    >
      <NavbarContent
        className="basis-1/5 sm:basis-full"
        justify="start"
      >
        <NavbarBrand
          as="li"
          className="gap-2 max-w-fit"
        >
          <NextLink
            className="flex items-center gap-2"
            href="/"
          >
            <VirusIcon
              size={22}
              className="shrink-0"
              style={{ color: 'var(--fd-haz)' }}
            />
            <p className="font-extrabold tracking-tight text-inherit">
              VMonitor
            </p>
          </NextLink>
        </NavbarBrand>
        <ul className="hidden lg:flex gap-5 justify-start ml-3">
          {siteConfig.navItems.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <NavbarItem key={item.href}>
                <NextLink
                  href={item.href}
                  className={clsx(
                    'fd-mono text-xs uppercase tracking-wider pb-1 border-b-2 transition-colors',
                    active
                      ? 'text-[var(--fd-ink)] border-[var(--fd-haz)] font-semibold'
                      : 'text-[var(--fd-muted)] border-transparent hover:text-[var(--fd-ink)]',
                  )}
                >
                  {item.label}
                </NextLink>
              </NavbarItem>
            );
          })}
        </ul>
      </NavbarContent>

      <NavbarContent
        className="sm:hidden basis-1 pl-4"
        justify="end"
      >
        <NavbarMenuToggle />
      </NavbarContent>

      <NavbarMenu className="bg-[var(--fd-paper)]">
        <div className="mx-4 mt-2 flex flex-col gap-2">
          {siteConfig.navMenuItems.map((item) => (
            <NavbarMenuItem key={item.href}>
              <Link
                href={item.href}
                size="lg"
                className={clsx(
                  'fd-mono uppercase tracking-wide',
                  isActive(pathname, item.href)
                    ? 'text-[var(--fd-ink)] font-semibold'
                    : 'text-[var(--fd-muted)]',
                )}
              >
                {item.label}
              </Link>
            </NavbarMenuItem>
          ))}
        </div>
      </NavbarMenu>
    </HeroUINavbar>
  );
};
