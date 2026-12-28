import type { InputHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { Icon } from './icons';
import { FIELD } from './surface';

export function Input({ className = '', ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`${FIELD} ${className}`} {...rest} />;
}

export function SearchInput({ className = '', ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className={`relative ${className}`}>
      <Icon name="search" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-zinc-400" />
      <input type="search" className={`${FIELD} w-full pl-9`} {...rest} />
    </div>
  );
}

export function Textarea({ className = '', ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={`${FIELD} h-auto resize-y py-2.5 leading-relaxed ${className}`} {...rest} />;
}
