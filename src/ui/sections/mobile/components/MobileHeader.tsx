import React from "react";
import { GitHub } from "@mui/icons-material";
import { GITHUB_REPO_URL } from "../../../../constants";

interface MobileHeaderProps {
  activeVersion?: string;
  isMenuOpen?: boolean;
  transparent?: boolean;
}

export function MobileHeader({ transparent = true }: MobileHeaderProps) {
  return (
    <header
      className={`sticky top-0 left-0 right-0 z-30 h-[var(--mobile-header-height,56px)] px-6 flex items-center justify-between select-none ${
        transparent
          ? "bg-transparent"
          : "bg-[#060606] after:content-[''] after:absolute after:-bottom-px after:left-0 after:right-0 after:h-px after:bg-[#060606]"
      }`}
    >
      {/* Brand logo */}
      <a href="/" className="flex items-center">
        <span className="text-lg font-medium tracking-wide text-white font-outfit lowercase">
          df-script
        </span>
      </a>

      {/* Action link: GitHub */}
      <div className="flex items-center gap-4 text-xs font-outfit uppercase tracking-widest">
        <a
          href={GITHUB_REPO_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="text-text-muted hover:text-white transition-colors"
          title="GitHub Repository"
          aria-label="GitHub Repository"
        >
          <GitHub style={{ fontSize: "18px" }} />
        </a>
      </div>
    </header>
  );
}
