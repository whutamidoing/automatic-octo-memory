"use client";
import Link from "next/link";
import { useState, useEffect, useRef } from "react";

export default function NavBarWrapper() {
  const navRef = useRef<HTMLElement | null>(null);
  const [navActive, setNavActive] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      setNavActive(!entries[0].isIntersecting);
    });

    if (navRef.current) {
      observer.observe(navRef.current);
    }

    return () => observer.disconnect();
  }, []);

  return (
    <header ref={navRef}>
      <NavBar active={navActive} />
    </header>
  );
}

function NavBar({ active }: { active: boolean }) {
  return (
    <>
      <nav
        className={`flex justify-between items-center transition-all z-10 w-full fixed ps-12 h-24 ${
          active
            ? "bg-[linear-gradient(120deg,var(--theme),var(--bg-alt))] text-amber-50"
            : "bg-transparent text-amber-50"
        }`}
      ></nav>
    </>
  );
}
