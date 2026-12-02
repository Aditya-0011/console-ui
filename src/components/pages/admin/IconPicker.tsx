import { useRef, useState } from "react";

import { ChevronDown, Search } from "lucide-react";
import { iconNames } from "lucide-react/dynamic";
import LUCIDE_ALIASES from "virtual:lucide-aliases";

import { PROJECT_ICON_PATTERN } from "@/lib/project-icons";
import { searchInputClass, selectTriggerClass } from "@/lib/styles";
import { cn } from "@/lib/utils";

import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { ProjectIcon } from "@/components/ProjectIcon";

const MAX_RESULTS = 96;

function canonicalIcon(name: string): string {
  const canonical = LUCIDE_ALIASES[name];
  return canonical && PROJECT_ICON_PATTERN.test(canonical) ? canonical : name;
}

const ICON_NAMES = [
  ...new Set(
    iconNames
      .filter((name) => PROJECT_ICON_PATTERN.test(name))
      .map(canonicalIcon),
  ),
].sort();

const ICON_ALIASES = new Map<string, string[]>();
for (const alias of iconNames) {
  const canonical = canonicalIcon(alias);
  if (canonical === alias || !PROJECT_ICON_PATTERN.test(alias)) continue;
  ICON_ALIASES.set(canonical, [...(ICON_ALIASES.get(canonical) ?? []), alias]);
}

const countFormat = new Intl.NumberFormat("en-US");

function searchIcons(query: string): string[] {
  const needle = query.trim().toLowerCase().replace(/\s+/g, "-");
  if (!needle) return ICON_NAMES;
  const exact: string[] = [];
  const prefix: string[] = [];
  const rest: string[] = [];
  for (const name of ICON_NAMES) {
    const terms = [name, ...(ICON_ALIASES.get(name) ?? [])];
    if (terms.includes(needle)) exact.push(name);
    else if (terms.some((term) => term.startsWith(needle))) prefix.push(name);
    else if (terms.some((term) => term.includes(needle))) rest.push(name);
  }
  return [...exact, ...prefix, ...rest];
}

function gridColumns(grid: HTMLElement): number {
  return Math.max(
    1,
    getComputedStyle(grid).gridTemplateColumns.split(" ").filter(Boolean)
      .length,
  );
}

type IconPickerProps = {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  labelId: string;
};

export default function IconPicker({
  value,
  onChange,
  disabled,
  labelId,
}: IconPickerProps) {
  const [open, setOpen] = useState(false);
  const selectedIcon = canonicalIcon(value);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const gridRef = useRef<HTMLDivElement>(null);

  const matches = searchIcons(query);
  const shown = matches.slice(0, MAX_RESULTS);
  const activeIndex = Math.min(active, Math.max(0, shown.length - 1));

  const focusItem = (index: number) => {
    const grid = gridRef.current;
    if (!grid || shown.length === 0) return;
    const next = Math.min(Math.max(index, 0), shown.length - 1);
    setActive(next);
    grid.querySelectorAll<HTMLButtonElement>("button")[next]?.focus();
  };

  const select = (name: string) => {
    onChange(name);
    setOpen(false);
  };

  const onGridKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const grid = gridRef.current;
    if (!grid) return;
    const columns = gridColumns(grid);
    const moves: Record<string, number> = {
      ArrowRight: 1,
      ArrowLeft: -1,
      ArrowDown: columns,
      ArrowUp: -columns,
    };
    if (event.key in moves) {
      event.preventDefault();
      focusItem(activeIndex + moves[event.key]);
    } else if (event.key === "Home") {
      event.preventDefault();
      focusItem(0);
    } else if (event.key === "End") {
      event.preventDefault();
      focusItem(shown.length - 1);
    }
  };

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          setQuery("");
          setActive(0);
        }
      }}
    >
      <PopoverTrigger
        disabled={disabled}
        aria-labelledby={`${labelId} ${labelId}-value`}
        className={cn(
          selectTriggerClass,
          "flex items-center gap-2 text-left disabled:cursor-not-allowed disabled:opacity-50",
        )}
      >
        <ProjectIcon name={value} className="size-4 text-lime-500" />
        <span
          id={`${labelId}-value`}
          className="min-w-0 flex-1 truncate"
          translate="no"
        >
          {value}
        </span>
        <ChevronDown
          aria-hidden="true"
          className="text-muted-foreground size-4 shrink-0"
        />
      </PopoverTrigger>
      <PopoverContent
        align="start"
        aria-label="Choose an icon"
        className="w-[min(22rem,calc(100vw-2rem))] gap-3 rounded-lg border border-white/20 bg-neutral-950 p-3"
      >
        <div className="relative">
          <Search
            aria-hidden="true"
            className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2"
          />
          <Input
            type="search"
            autoFocus
            aria-label="Search icons"
            placeholder="Search icons…"
            autoComplete="off"
            spellCheck={false}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                focusItem(0);
              } else if (e.key === "Enter") {
                e.preventDefault();
                if (shown[0]) select(shown[0]);
              }
            }}
            className={searchInputClass}
          />
        </div>
        {shown.length === 0 ? (
          <p className="text-muted-foreground py-6 text-center text-sm">
            No icons match &ldquo;{query.trim()}&rdquo;.
          </p>
        ) : (
          <div
            ref={gridRef}
            role="group"
            aria-label="Icons"
            onKeyDown={onGridKeyDown}
            className="grid max-h-64 grid-cols-[repeat(auto-fill,minmax(2.25rem,1fr))] gap-1 overflow-y-auto overscroll-contain p-0.5"
          >
            {shown.map((name, index) => {
              const selected = name === selectedIcon;
              return (
                <Tooltip key={name}>
                  <TooltipTrigger
                    render={
                      <button
                        type="button"
                        aria-label={name}
                        aria-pressed={selected}
                        tabIndex={index === activeIndex ? 0 : -1}
                        onFocus={() => setActive(index)}
                        onClick={() => select(name)}
                        className={cn(
                          "flex aspect-square items-center justify-center rounded-md text-neutral-300 transition-colors outline-none hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-lime-500",
                          selected &&
                            "bg-lime-500/15 text-lime-500 ring-1 ring-lime-500 hover:bg-lime-500/20 hover:text-lime-400",
                        )}
                      />
                    }
                  >
                    <ProjectIcon name={name} className="size-4" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <span translate="no">{name}</span>
                  </TooltipContent>
                </Tooltip>
              );
            })}
          </div>
        )}
        <p aria-live="polite" className="text-muted-foreground text-xs">
          {matches.length > shown.length
            ? `Showing ${countFormat.format(shown.length)} of ${countFormat.format(matches.length)} icons. Keep typing to narrow down.`
            : `${countFormat.format(matches.length)} ${matches.length === 1 ? "icon" : "icons"}`}
        </p>
      </PopoverContent>
    </Popover>
  );
}
