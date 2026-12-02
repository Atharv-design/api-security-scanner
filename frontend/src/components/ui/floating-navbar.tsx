"use client";

import React from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

export interface FloatingNavItem {
  name: string;
  link: string;
  icon?: React.ReactNode;
  active?: boolean;
  onClick?: () => void;
}

export const FloatingNav = ({
  navItems,
  rightAction,
  className,
}: {
  navItems: FloatingNavItem[];
  rightAction?: React.ReactNode;
  className?: string;
}) => {
  return (
    <motion.nav
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      aria-label="Primary Navigation"
      className={cn(
        "fixed inset-x-0 top-4 z-50 mx-auto flex max-w-fit items-center justify-center gap-1 rounded-full border border-[#BC6FF1]/30 bg-[#000000]/35 px-3 py-2 backdrop-blur-xl shadow-[0_8px_32px_rgba(82,5,123,0.35)]",
        className,
      )}
    >
      {navItems.map((navItem) => {
        const itemClassName = cn(
          "relative flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all duration-200",
          navItem.active
            ? "border border-[#892CDC]/70 bg-gradient-to-r from-[#52057B]/75 to-[#892CDC]/40 text-white shadow-[0_0_16px_rgba(137,44,220,0.35)]"
            : "border border-transparent text-[#BC6FF1]/85 hover:border-[#52057B]/70 hover:bg-[#52057B]/30 hover:text-white",
        );

        const content = (
          <>
            <span className="flex shrink-0 items-center justify-center">
              {navItem.icon}
            </span>
            <span className="hidden whitespace-nowrap sm:inline-block">
              {navItem.name}
            </span>
          </>
        );

        if (navItem.onClick) {
          return (
            <button
              key={navItem.name}
              type="button"
              onClick={navItem.onClick}
              title={navItem.name}
              className={itemClassName}
            >
              {content}
            </button>
          );
        }

        return (
          <Link
            key={navItem.link}
            to={navItem.link}
            title={navItem.name}
            className={itemClassName}
          >
            {content}
          </Link>
        );
      })}
      {rightAction && (
        <div className="ml-1 flex items-center border-l border-[#52057B]/50 pl-2">
          {rightAction}
        </div>
      )}
    </motion.nav>
  );
};
