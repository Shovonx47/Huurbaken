'use client';

import {Accordion as BaseAccordion} from '@base-ui/react/accordion';

import {cn} from '@/lib/utils';

export type AccordionItemData = {
  id: string;
  question: string;
  answer: string;
};

type AccordionProps = {
  items: readonly AccordionItemData[];
  multiple?: boolean;
  defaultOpenIds?: readonly string[];
  className?: string;
};

/**
 * Accessible disclosure list built on Base UI Accordion.
 * Uses CSS `grid-rows-[0fr -> 1fr]` so layout smoothly opens without JS
 * height measurements, paired with a crisp SVG plus/minus line morph.
 */
export function Accordion({items, multiple = false, defaultOpenIds, className}: AccordionProps) {
  return (
    <BaseAccordion.Root
      multiple={multiple}
      defaultValue={defaultOpenIds ? [...defaultOpenIds] : undefined}
      className={cn('border-t border-stone', className)}
    >
      {items.map((item) => (
        <BaseAccordion.Item key={item.id} value={item.id} className="border-b border-stone">
          <BaseAccordion.Header className="m-0">
            <BaseAccordion.Trigger className="group flex w-full cursor-pointer items-center justify-between gap-4 py-5 text-left font-medium text-ink transition-colors duration-150 ease-brand hover:text-ink-2">
              <span className="text-lead font-medium text-ink">{item.question}</span>
              <span
                aria-hidden="true"
                className="relative flex size-5 shrink-0 items-center justify-center text-ink-2"
              >
                <span className="h-[1.5px] w-3.5 bg-current transition-transform duration-300 ease-brand" />
                <span className="absolute h-3.5 w-[1.5px] bg-current transition-transform duration-300 ease-brand group-data-panel-open:scale-y-0" />
              </span>
            </BaseAccordion.Trigger>
          </BaseAccordion.Header>
          <BaseAccordion.Panel
            keepMounted
            className="grid grid-rows-[0fr] opacity-0 transition-[grid-template-rows,opacity] duration-300 ease-brand data-open:grid-rows-[1fr] data-open:opacity-100"
          >
            <div className="overflow-hidden">
              <p className="max-w-[65ch] pb-6 text-body text-ink-2">{item.answer}</p>
            </div>
          </BaseAccordion.Panel>
        </BaseAccordion.Item>
      ))}
    </BaseAccordion.Root>
  );
}
