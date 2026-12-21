import React, { useState } from 'react';
import {
  Sparkles,
  Camera,
  Languages,
  History,
  Info,
  Menu,
  X,
  MessageSquareText,
  Sun,
  Moon,
} from 'lucide-react';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onOpenAgentChat?: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  onOpenAgentChat,
  theme,
  onToggleTheme,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isDark = theme === 'dark';

  const navItems = [
    { id: 'home', label: 'Home', fullLabel: 'Home', icon: Sparkles },
    { id: 'transliterate', label: 'Transliterate', fullLabel: 'Transliterate', icon: Languages },
    { id: 'camera', label: 'Camera', fullLabel: 'Camera & OCR', icon: Camera },
    { id: 'history', label: 'History', fullLabel: 'History', icon: History },
    { id: 'about', label: 'About', fullLabel: 'About & Tech', icon: Info },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 shadow-xs transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-3 h-16">
          {/* Brand Logo */}
          <button
            onClick={() => {
              setActiveTab('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-2.5 sm:gap-3 group text-left cursor-pointer shrink-0 whitespace-nowrap"
          >
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-amber-600 via-orange-500 to-amber-500 flex items-center justify-center text-white shadow-md shadow-orange-500/20 group-hover:scale-105 transition-transform duration-200 shrink-0">
              <span className="font-devanagari text-xl sm:text-2xl font-bold leading-none select-none">लि</span>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-lg sm:text-xl leading-none tracking-tight text-slate-900 dark:text-slate-100 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors whitespace-nowrap">
                  Lipika <span className="text-amber-600 dark:text-amber-500 font-bold">AI</span>
                </span>
                <span className="hidden sm:inline-flex lg:hidden xl:inline-flex text-[10px] leading-none font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200/60 dark:border-amber-800/60 shrink-0">
                  Agent
                </span>
              </div>
              <p className="text-[11px] leading-tight text-slate-500 dark:text-slate-400 font-medium hidden sm:block lg:hidden xl:block mt-0.5 whitespace-nowrap">
                See it. Read it. Speak it.
              </p>
            </div>
          </button>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-1 bg-slate-100/80 dark:bg-slate-800/80 p-1 rounded-xl border border-slate-200/70 dark:border-slate-700/70 shrink-0">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center gap-1.5 xl:gap-2 px-2.5 xl:px-3.5 py-1.5 rounded-lg text-[13px] xl:text-sm font-semibold transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs border border-slate-200/60 dark:border-slate-700'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white/60 dark:hover:bg-slate-700/60 border border-transparent'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-amber-600 dark:text-amber-400' : 'text-slate-400 dark:text-slate-400'}`} />
                  <span className="xl:hidden">{item.label}</span>
                  <span className="hidden xl:inline">{item.fullLabel}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Action Buttons (Desktop) */}
          <div className="hidden lg:flex items-center gap-2 shrink-0">
            <button
              onClick={onToggleTheme}
              className="w-9 h-9 flex items-center justify-center rounded-lg text-slate-600 dark:text-amber-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer shrink-0"
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {onOpenAgentChat && (
              <button
                onClick={onOpenAgentChat}
                className="flex items-center gap-1.5 h-9 px-2.5 xl:px-3 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                title="Chat with Lipika AI Agent"
                aria-label="Open AI Agent Assistant"
              >
                <MessageSquareText className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <span className="hidden xl:inline">Agent</span>
              </button>
            )}

            <button
              onClick={() => setActiveTab('transliterate')}
              className="flex items-center gap-1.5 h-9 px-3.5 xl:px-4 rounded-xl text-[13px] xl:text-sm font-semibold text-white bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 shadow-sm shadow-orange-500/20 transition-all cursor-pointer hover:shadow-md whitespace-nowrap shrink-0"
            >
              <span className="xl:hidden">Start</span>
              <span className="hidden xl:inline">Transliterate Now</span>
              <span className="font-devanagari text-amber-200 font-bold leading-none">हि</span>
            </button>
          </div>

          {/* Mobile & Tablet Action Buttons (< 1024px) */}
          <div className="flex lg:hidden items-center gap-2 shrink-0">
            <button
              onClick={onToggleTheme}
              className="w-9 h-9 flex items-center justify-center rounded-lg text-slate-600 dark:text-amber-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer shrink-0"
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            {onOpenAgentChat && (
              <button
                onClick={onOpenAgentChat}
                className="hidden sm:flex items-center gap-1.5 h-9 px-3 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                title="Chat with Lipika AI Agent"
              >
                <MessageSquareText className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <span>Agent</span>
              </button>
            )}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="w-9 h-9 flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 focus:outline-none cursor-pointer shrink-0"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile & Tablet Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 pt-2 pb-4 space-y-1 shadow-lg animate-in slide-in-from-top-2 duration-150">
          <div className="px-2 py-1 text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
            Navigation
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-300 font-semibold'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className={`w-5 h-5 shrink-0 ${isActive ? 'text-amber-600 dark:text-amber-400' : 'text-slate-400 dark:text-slate-500'}`} />
                {item.fullLabel}
              </button>
            );
          })}

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-2">
            {onOpenAgentChat && (
              <button
                onClick={() => {
                  onOpenAgentChat();
                  setMobileMenuOpen(false);
                }}
                className="sm:hidden w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
              >
                <MessageSquareText className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>Ask AI Agent</span>
              </button>
            )}
            <button
              onClick={() => {
                setActiveTab('transliterate');
                setMobileMenuOpen(false);
              }}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-amber-600 to-orange-600 cursor-pointer"
            >
              <span>Start Transliteration</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
