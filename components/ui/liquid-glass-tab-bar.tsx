"use client";

import Link from "next/link";
import type { ComponentType, CSSProperties, SVGProps } from "react";
import styles from "./liquid-glass-tab-bar.module.css";

export type LiquidGlassTab = {
  href: string;
  label: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
};

type LiquidGlassTabBarProps = {
  items: LiquidGlassTab[];
  pathname: string;
  className?: string;
};

export function LiquidGlassTabBar({ items, pathname, className = "" }: LiquidGlassTabBarProps) {
  const activeIndex = items.findIndex((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));
  const style = {
    "--tab-count": items.length,
    "--active-index": Math.max(0, activeIndex),
    "--has-active": activeIndex === -1 ? 0 : 1,
  } as CSSProperties;

  return (
    <div className={`${styles.bar} ${className}`} style={style}>
      <span className={styles.lens} aria-hidden="true" />
      {items.map(({ href, label, Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`${styles.item} ${active ? styles.active : ""}`}
          >
            <Icon className={styles.icon} />
            <span className={styles.label}>{label}</span>
          </Link>
        );
      })}
    </div>
  );
}
