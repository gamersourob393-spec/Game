import { Home, Gamepad2, Users, MessageSquare, User } from 'lucide-react';
import { TabKey } from '../lib/types';

interface BottomNavProps {
  activeTab: TabKey;
  onSelect: (tab: TabKey) => void;
  pendingRequests?: number;
  unreadChats?: number;
}

const NAV_ITEMS: { key: TabKey; label: string; icon: typeof Home }[] = [
  { key: 'home', label: 'HOME', icon: Home },
  { key: 'games', label: 'GAME', icon: Gamepad2 },
  { key: 'friends', label: 'FRIEND', icon: Users },
  { key: 'chat', label: 'CHAT', icon: MessageSquare },
  { key: 'profile', label: 'PROFILE', icon: User },
];

export function BottomNav({ activeTab, onSelect, pendingRequests = 0, unreadChats = 0 }: BottomNavProps) {
  return (
    <nav
      aria-label="Primary Navigation"
      className="fixed bottom-0 left-0 right-0 z-40 px-2 sm:px-4 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5 bg-gradient-to-t from-[#021222] via-[#03192e]/95 to-transparent pointer-events-none"
    >
      <div className="max-w-lg lg:max-w-xl mx-auto grid grid-cols-5 gap-1.5 sm:gap-2.5 pointer-events-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.key;
          const count = item.key === 'friends' ? pendingRequests : item.key === 'chat' ? unreadChats : 0;

          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onSelect(item.key)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative min-h-[54px] sm:min-h-[58px] rounded-xl flex flex-col items-center justify-center gap-0.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#50D0E8] focus-visible:outline-offset-2 ${
                isActive ? 'nav-tile nav-tile-active' : 'nav-tile opacity-95 hover:brightness-105'
              }`}
            >
              {count > 0 && (
                <span className="absolute -top-1.5 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#F778E8] text-[#031b31] text-[10px] font-bold flex items-center justify-center tabular-nums shadow-md">
                  {count > 9 ? '9+' : count}
                </span>
              )}
              <Icon
                className={`w-5 h-5 sm:w-[22px] sm:h-[22px] drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)] ${
                  isActive ? 'text-white scale-105' : 'text-white/95'
                }`}
                strokeWidth={2.4}
              />
              <span className="font-display text-[10px] sm:text-[11px] font-bold tracking-wide text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)] whitespace-nowrap shrink-0">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
