import {Stat, type StatProps} from '@/components/Stat';
import {cn} from '@/lib/utils';

type StatStripProps = {
  items: readonly Omit<StatProps, 'className'>[];
  className?: string;
};

/** Four-column architectural metric band separated by 1px stone hairlines. */
export function StatStrip({items, className}: StatStripProps) {
  return (
    <dl
      className={cn(
        'grid grid-cols-1 gap-y-8 border-y border-stone py-8 sm:grid-cols-2 sm:gap-x-8 lg:grid-cols-4 lg:gap-0 lg:py-10',
        className,
      )}
    >
      {items.map((item, index) => (
        <Stat
          key={item.label}
          {...item}
          className={cn(
            index > 0 && 'lg:border-l lg:border-stone lg:pl-8',
            index < items.length - 1 && 'lg:pr-8',
          )}
        />
      ))}
    </dl>
  );
}
