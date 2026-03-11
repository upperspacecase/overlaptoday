import { Input } from "@/components/ui/input";

interface DatePickerProps {
  value?: string;
  onChange?: (date: string) => void;
  placeholder?: string;
  disabled?: boolean;
  testId?: string;
}

export function DatePicker({ value, onChange, placeholder = "Pick a date", disabled, testId }: DatePickerProps) {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (onChange) {
      onChange(e.target.value);
    }
  };

  return (
    <Input
      type="date"
      value={value || ""}
      onChange={handleChange}
      disabled={disabled}
      data-testid={testId}
      className="w-full"
    />
  );
}
