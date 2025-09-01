import { registerDecorator, ValidationOptions, ValidationArguments } from "class-validator";

export function HasNonEmptyLangMap(validationOptions?: ValidationOptions) {
  return function (object: any, propertyName: string) {
    registerDecorator({
      name: "HasNonEmptyLangMap",
      target: object.constructor,
      propertyName,
      options: validationOptions,
      validator: {
        validate(value: Record<string, string>) {
          if (!value || typeof value !== "object") return false;
          return Object.values(value).some((v) => (v ?? "").trim().length > 0);
        },
        defaultMessage(args: ValidationArguments) {
          return `${args.property} must include at least one non-empty translation`;
        },
      },
    });
  };
}
