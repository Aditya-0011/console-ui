import { useId } from "react";

import { useAuth } from "@/contexts/AuthContext";
import { TOKEN_EXPIRY_DAYS } from "@/lib/objects";
import {
  inputClass,
  selectContentClass,
  selectTriggerClass,
} from "@/lib/styles";
import { PUBLISH_SCOPE, TOKEN_SCOPES } from "@/lib/token-scopes";
import { cn } from "@/lib/utils";

import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type FieldErrors = ({ message?: string } | undefined)[];

type ScopeFieldsProps = {
  value: string[];
  onChange: (value: string[]) => void;
  errors: FieldErrors;
  disabled: boolean;
};

export function ScopeFields({
  value,
  onChange,
  errors,
  disabled,
}: ScopeFieldsProps) {
  const id = useId();
  const { canPublishNotes } = useAuth();

  return (
    <FieldSet>
      <FieldLegend variant="label">Permissions</FieldLegend>
      <ul className="flex flex-col gap-3">
        {TOKEN_SCOPES.map((scope) => {
          const checked = value.includes(scope.value);
          const blocked = scope.value === PUBLISH_SCOPE && !canPublishNotes;
          const scopeId = `${id}-${scope.value}`;
          return (
            <li key={scope.value} className="flex items-start gap-3">
              <Checkbox
                id={scopeId}
                className="mt-0.5"
                checked={checked}
                onCheckedChange={(next) =>
                  onChange(
                    TOKEN_SCOPES.map((entry) => entry.value).filter((entry) =>
                      entry === scope.value ? next : value.includes(entry),
                    ),
                  )
                }
                disabled={disabled || (blocked && !checked)}
              />
              <label
                htmlFor={scopeId}
                className={cn(
                  "flex min-w-0 flex-1 flex-col text-sm",
                  blocked && "text-muted-foreground",
                )}
              >
                {scope.label}
                <span className="text-muted-foreground text-xs">
                  {blocked
                    ? "Your account can't publish notes"
                    : scope.description}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      {errors.length > 0 && <FieldError errors={errors} />}
    </FieldSet>
  );
}

type FolderFieldsProps = {
  limited: boolean;
  onLimitedChange: (limited: boolean) => void;
  value: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  errors: FieldErrors;
  disabled: boolean;
};

export function FolderFields({
  limited,
  onLimitedChange,
  value,
  onChange,
  onBlur,
  errors,
  disabled,
}: FolderFieldsProps) {
  const id = useId();
  const isInvalid = errors.length > 0;

  return (
    <FieldSet>
      <FieldLegend variant="label">Folders</FieldLegend>
      <div className="flex items-center gap-3">
        <Checkbox
          id={`${id}-limited`}
          checked={limited}
          onCheckedChange={(next) => onLimitedChange(next)}
          disabled={disabled}
        />
        <label htmlFor={`${id}-limited`} className="text-sm">
          Limit to chosen folders
        </label>
      </div>
      {limited && (
        <Field data-invalid={isInvalid}>
          <FieldLabel htmlFor={`${id}-folders`} className="sr-only">
            Allowed folders
          </FieldLabel>
          <Textarea
            id={`${id}-folders`}
            name="folders"
            rows={3}
            spellCheck={false}
            placeholder={"AI\nWork/Ideas"}
            value={value}
            onBlur={onBlur}
            onChange={(e) => onChange(e.target.value)}
            aria-invalid={isInvalid}
            aria-describedby={`${id}-folders-hint`}
            disabled={disabled}
            className={inputClass}
          />
          <FieldDescription id={`${id}-folders-hint`}>
            One per line, spelled as in Folio. Subfolders are included;
            everything else stays hidden.
          </FieldDescription>
          {isInvalid && <FieldError errors={errors} />}
        </Field>
      )}
    </FieldSet>
  );
}

type ExpiryFieldProps = {
  value: number;
  onChange: (value: number) => void;
  disabled: boolean;
};

export function ExpiryField({ value, onChange, disabled }: ExpiryFieldProps) {
  const id = useId();

  return (
    <Field>
      <FieldLabel htmlFor={id}>Expires In</FieldLabel>
      <Select
        value={String(value)}
        onValueChange={(next) => onChange(Number(next))}
        disabled={disabled}
      >
        <SelectTrigger id={id} className={selectTriggerClass}>
          <SelectValue>{value} days</SelectValue>
        </SelectTrigger>
        <SelectContent className={selectContentClass}>
          <SelectGroup>
            {TOKEN_EXPIRY_DAYS.map((days) => (
              <SelectItem key={days} value={String(days)}>
                {days} days
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </Field>
  );
}
