'use client';

import React, { useState } from 'react';
import * as Popover from '@radix-ui/react-popover';
import { DayPicker, type DropdownProps } from 'react-day-picker';
import { vi } from 'react-day-picker/locale';
import { CalendarDays } from 'lucide-react';
import { Select } from './Select';
import 'react-day-picker/style.css';

const pad = (n: number) => String(n).padStart(2, '0');
const toIso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
function fromIso(value: string | undefined): Date | undefined {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? '');
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : undefined;
}

/** Ô chọn tháng và năm trên đầu lịch, dùng chung ô chọn của trang. */
function CaptionDropdown({ options, value, onChange, disabled, 'aria-label': label }: DropdownProps) {
  return (
    <Select
      value={String(value ?? '')}
      aria-label={label}
      disabled={disabled}
      className="dp-caption-select"
      onChange={(e) => onChange?.({ target: { value: e.target.value } } as React.ChangeEvent<HTMLSelectElement>)}
    >
      {options?.map((o) => (
        <option key={o.value} value={o.value} disabled={o.disabled}>
          {o.label}
        </option>
      ))}
    </Select>
  );
}

/**
 * Ô chọn ngày: bấm mở lịch (react-day-picker) trong một khung nổi, chọn nhanh tháng và năm bằng hai ô chọn.
 * Giá trị vào và ra đều là chuỗi YYYY-MM-DD như ô ngày gốc của trình duyệt.
 */
export function DatePicker({
  value,
  onChange,
  min,
  max,
  disabled,
  id,
  className,
  placeholder = 'Chọn ngày',
  ...rest
}: {
  value: string;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
  disabled?: boolean;
  id?: string;
  className?: string;
  placeholder?: string;
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
  'data-testid'?: string;
}) {
  const [open, setOpen] = useState(false);
  const selected = fromIso(value);
  const start = fromIso(min);
  const end = fromIso(max);

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger {...rest} id={id} type="button" disabled={disabled} className={`rs-trigger ${className ?? ''}`}>
        <span className={selected ? undefined : 'dp-placeholder'}>
          {selected ? `${pad(selected.getDate())}/${pad(selected.getMonth() + 1)}/${selected.getFullYear()}` : placeholder}
        </span>
        <CalendarDays className="rs-icon" width={16} height={16} strokeWidth={1.9} />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content className="dp-content" align="start" sideOffset={6} collisionPadding={10}>
          <DayPicker
            mode="single"
            locale={vi}
            captionLayout="dropdown"
            startMonth={start}
            endMonth={end}
            disabled={[...(start ? [{ before: start }] : []), ...(end ? [{ after: end }] : [])]}
            defaultMonth={selected ?? end}
            selected={selected}
            onSelect={(day) => {
              if (!day) return;
              onChange(toIso(day));
              setOpen(false);
            }}
            components={{ Dropdown: CaptionDropdown }}
          />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
