import { Link } from "@tanstack/react-router";
import { AlertTriangle, LayoutDashboard, Menu, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";

export default function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-foreground text-primary-foreground shadow-elevated">
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
        {/* Logo */}
        <Link
          to="/"
          className="flex items-center gap-2 group"
          data-ocid="nav.link"
        >
          <div className="w-8 h-8 rounded-md bg-primary flex items-center justify-center">
            <AlertTriangle
              className="w-4 h-4 text-primary-foreground"
              strokeWidth={2.5}
            />
          </div>
          <span className="font-display font-700 text-lg text-primary-foreground tracking-tight">
            Pothole<span className="text-primary">Reporter</span>
          </span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden sm:flex items-center gap-1">
          <Link
            to="/"
            className="px-4 py-2 rounded-md text-sm font-medium text-primary-foreground/80 hover:text-primary-foreground hover:bg-white/10 transition-colors"
            data-ocid="nav.report.link"
          >
            Report Pothole
          </Link>
          <Link
            to="/admin"
            className="flex items-center gap-1.5 px-4 py-2 rounded-md text-sm font-medium text-primary-foreground/80 hover:text-primary-foreground hover:bg-white/10 transition-colors"
            data-ocid="nav.admin.link"
          >
            <LayoutDashboard className="w-4 h-4" />
            Admin
          </Link>
        </nav>

        {/* Mobile hamburger */}
        <button
          type="button"
          className="sm:hidden p-2 rounded-md text-primary-foreground/80 hover:bg-white/10 transition-colors"
          onClick={() => setOpen(!open)}
          aria-label="Toggle menu"
        >
          {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile drawer */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="sm:hidden overflow-hidden bg-foreground border-t border-white/10"
          >
            <div className="px-4 py-3 flex flex-col gap-1">
              <Link
                to="/"
                className="px-3 py-2.5 rounded-md text-sm font-medium text-primary-foreground/80 hover:bg-white/10 transition-colors"
                onClick={() => setOpen(false)}
                data-ocid="nav.report.link"
              >
                Report Pothole
              </Link>
              <Link
                to="/admin"
                className="flex items-center gap-2 px-3 py-2.5 rounded-md text-sm font-medium text-primary-foreground/80 hover:bg-white/10 transition-colors"
                onClick={() => setOpen(false)}
                data-ocid="nav.admin.link"
              >
                <LayoutDashboard className="w-4 h-4" />
                Admin Dashboard
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
