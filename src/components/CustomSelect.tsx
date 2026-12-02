import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Search } from './icons/solarIcons';
import { useSlidingIndicator } from '../lib/useSlidingIndicator';

export interface CustomSelectOption {
  value: string;
  label: string;
  badge?: string;
}

interface CustomSelectProps {
  id?: string;
  value: string;
  options: CustomSelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  fullWidth?: boolean;
}

export const CustomSelect: React.FC<CustomSelectProps> = ({
  id,
  value,
  options,
  onChange,
  placeholder = 'Selecionar...',
  disabled = false,
  fullWidth = true,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlightIdx, setHighlightIdx] = useState(0);
  const [pos, setPos] = useState<{
    top: number;
    left: number;
    width: number;
    origin: 'top-left' | 'bottom-left';
  }>({ top: 0, left: 0, width: 220, origin: 'top-left' });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const selectedOpt = useMemo(
    () => options.find((o) => o.value === value) ?? null,
    [options, value]
  );

  const showSearch = options.length > 8;

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => o.label.toLowerCase().includes(q));
  }, [options, query]);

  const slidingPillRef = useSlidingIndicator({
    containerRef: listRef,
    activeSelector: '.custom-select-item.highlighted',
    activeKey: open ? `open:${highlightIdx}:${filteredOptions[highlightIdx]?.value ?? ''}` : 'closed',
    layoutKey: `${open ? 'open' : 'closed'}:${filteredOptions.length}`,
  });

  const computePosition = () => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const menuWidth = Math.max(rect.width, 200);
    const estimatedHeight = Math.min(310, options.length * 38 + (showSearch ? 48 : 16));
    const openUpwards =
      rect.bottom + estimatedHeight + 12 > window.innerHeight && rect.top > estimatedHeight;
    const top = openUpwards
      ? Math.max(8, rect.top - estimatedHeight - 6)
      : Math.min(window.innerHeight - estimatedHeight - 8, rect.bottom + 6);
    const left = Math.max(8, Math.min(window.innerWidth - menuWidth - 8, rect.left));
    setPos({
      top,
      left,
      width: menuWidth,
      origin: openUpwards ? 'bottom-left' : 'top-left',
    });
  };

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (disabled) return;
    if (!open) {
      computePosition();
      setQuery('');
      const idx = Math.max(
        0,
        options.findIndex((o) => o.value === value)
      );
      setHighlightIdx(idx);
      setOpen(true);
    } else {
      setOpen(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    if (showSearch) {
      requestAnimationFrame(() => searchInputRef.current?.focus());
    }

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setHighlightIdx((i) => (filteredOptions.length > 0 ? (i + 1) % filteredOptions.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setHighlightIdx((i) =>
          filteredOptions.length > 0
            ? (i - 1 + filteredOptions.length) % filteredOptions.length
            : 0
        );
      } else if (e.key === 'Enter' && filteredOptions[highlightIdx]) {
        e.preventDefault();
        onChange(filteredOptions[highlightIdx].value);
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    const onResize = () => computePosition();

    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('resize', onResize);
    };
  }, [open, filteredOptions, highlightIdx, onChange, showSearch]);

  return (
    <>
      <button
        id={id}
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={handleToggle}
        className={`custom-select-trigger ${open ? 'open' : ''} ${fullWidth ? 'full-width' : ''}`}
      >
        <span className="custom-select-label">
          {selectedOpt ? selectedOpt.label : placeholder}
        </span>
        <ChevronDown
          size={16}
          className={`custom-select-caret ${open ? 'rotated' : ''}`}
        />
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            className="custom-select-menu"
            data-origin={pos.origin}
            style={{ top: pos.top, left: pos.left, width: pos.width }}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
          >
            {showSearch && (
              <div className="custom-select-search">
                <Search size={14} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                <input
                  ref={searchInputRef}
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setHighlightIdx(0);
                  }}
                  placeholder="Filtrar opções..."
                />
              </div>
            )}

            <div ref={listRef} className="custom-select-list">
              <span
                ref={slidingPillRef}
                className="custom-select-sliding-pill"
                aria-hidden="true"
              />
              {filteredOptions.map((opt, idx) => {
                const isSelected = opt.value === value;
                const isHighlighted = idx === highlightIdx;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    className={`custom-select-item ${isSelected ? 'selected' : ''} ${
                      isHighlighted ? 'highlighted' : ''
                    }`}
                    onMouseEnter={() => setHighlightIdx(idx)}
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                      triggerRef.current?.focus();
                    }}
                  >
                    <span className="custom-select-item-label">{opt.label}</span>
                    {opt.badge && <span className="custom-select-badge">{opt.badge}</span>}
                    {isSelected && <Check size={14} className="custom-select-check" />}
                  </button>
                );
              })}
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
