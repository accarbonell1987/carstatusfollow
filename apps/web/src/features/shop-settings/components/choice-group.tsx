import { cn, RadioGroup, RadioGroupItem } from '@core/ui';

/**
 * A choice between providers in the assistant's sections: each option a radio and its
 * explanation, in a box the whole box selects.
 */

export interface ChoiceOption<T extends string> {
  value: T;
  title: string;
  description: string;
}

interface ChoiceGroupProps<T extends string> {
  id: string;
  label: string;
  value: T;
  options: readonly ChoiceOption<T>[];
  isDisabled: boolean;
  onChange: (value: T) => void;
}

export function ChoiceGroup<T extends string>({
  id,
  label,
  value,
  options,
  isDisabled,
  onChange,
}: ChoiceGroupProps<T>) {
  return (
    <RadioGroup
      aria-label={label}
      value={value}
      disabled={isDisabled}
      onValueChange={(next) => {
        onChange(next as T);
      }}
      // Three options side by side read as one row; two, as a pair.
      className={cn('grid gap-3', options.length === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2')}
    >
      {options.map((option) => (
        <label
          key={option.value}
          htmlFor={`${id}-${option.value}`}
          className="has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:ring-primary flex cursor-pointer items-start gap-3 rounded-lg border p-4 has-[[data-state=checked]]:ring-1"
        >
          <RadioGroupItem id={`${id}-${option.value}`} value={option.value} className="mt-0.5" />
          <span className="flex flex-col gap-1">
            <span className="text-sm font-medium">{option.title}</span>
            <span className="text-muted-foreground text-sm">{option.description}</span>
          </span>
        </label>
      ))}
    </RadioGroup>
  );
}
