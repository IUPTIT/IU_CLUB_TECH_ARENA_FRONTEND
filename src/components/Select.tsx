'use client';

import React, { Children, Fragment, isValidElement } from 'react';
import * as RS from '@radix-ui/react-select';
import { Check, ChevronDown } from 'lucide-react';

type Item = { value: string; label: React.ReactNode; disabled?: boolean };
type OptionProps = { value?: string | number; children?: React.ReactNode; disabled?: boolean };

// Radix không nhận giá trị rỗng cho một mục, nên mục "tất cả" (value="") đi qua một khóa thay thế.
const EMPTY = '__empty__';
const toKey = (v: string) => (v === '' ? EMPTY : v);
const fromKey = (v: string) => (v === EMPTY ? '' : v);

function collect(children: React.ReactNode, out: Item[]) {
  Children.forEach(children, (child) => {
    if (!isValidElement<OptionProps>(child)) return;
    if (child.type === Fragment || child.type === 'optgroup') collect(child.props.children, out);
    else if (child.type === 'option')
      out.push({
        value: String(child.props.value ?? child.props.children ?? ''),
        label: child.props.children,
        disabled: child.props.disabled,
      });
  });
}

export interface SelectProps {
  value: string | number;
  /** Cùng dạng với ô chọn gốc của trình duyệt để các màn cũ đổi sang không phải sửa hàm xử lý. */
  onChange?: (event: { target: { value: string } }) => void;
  children: React.ReactNode;
  className?: string;
  id?: string;
  name?: string;
  disabled?: boolean;
  placeholder?: string;
  'aria-label'?: string;
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
  'data-testid'?: string;
}

/**
 * Ô chọn dựng trên Radix Select: danh sách xổ ra theo màu của trang thay cho danh sách mặc định của hệ điều hành.
 * Nhận các thẻ <option> làm con như ô chọn gốc. Dùng được bàn phím (mũi tên, gõ chữ để nhảy tới mục, Esc).
 */
export function Select({ value, onChange, children, className, placeholder, disabled, name, ...trigger }: SelectProps) {
  const items: Item[] = [];
  collect(children, items);
  return (
    <RS.Root
      value={toKey(String(value))}
      onValueChange={(v) => onChange?.({ target: { value: fromKey(v) } })}
      disabled={disabled}
      name={name}
    >
      <RS.Trigger {...trigger} className={`rs-trigger ${className ?? ''}`}>
        <span className="min-w-0 truncate">
          <RS.Value placeholder={placeholder} />
        </span>
        <RS.Icon className="rs-icon">
          <ChevronDown width={16} height={16} strokeWidth={2} />
        </RS.Icon>
      </RS.Trigger>
      <RS.Portal>
        <RS.Content className="rs-content" position="popper" sideOffset={6} collisionPadding={10}>
          <RS.Viewport className="rs-viewport">
            {items.map((item) => (
              <RS.Item key={item.value} value={toKey(item.value)} disabled={item.disabled} className="rs-item">
                <RS.ItemText>{item.label}</RS.ItemText>
                <RS.ItemIndicator className="rs-check">
                  <Check width={15} height={15} strokeWidth={2.4} />
                </RS.ItemIndicator>
              </RS.Item>
            ))}
          </RS.Viewport>
        </RS.Content>
      </RS.Portal>
    </RS.Root>
  );
}
