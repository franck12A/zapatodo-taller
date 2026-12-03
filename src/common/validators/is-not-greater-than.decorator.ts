import {
  registerDecorator,
  type ValidationArguments,
  type ValidationOptions,
  ValidatorConstraint,
  type ValidatorConstraintInterface,
} from 'class-validator';

@ValidatorConstraint({ name: 'isNotGreaterThan', async: false })
export class IsNotGreaterThanConstraint implements ValidatorConstraintInterface {
  validate(value: unknown, args: ValidationArguments): boolean {
    if (value === undefined || value === null) {
      return true;
    }

    const [relatedProperty] = args.constraints as [string];
    const related = (args.object as Record<string, unknown>)[relatedProperty];

    if (typeof value !== 'number' || typeof related !== 'number') {
      return true;
    }

    return value <= related;
  }

  defaultMessage(args: ValidationArguments): string {
    const [relatedProperty] = args.constraints as [string];
    return `${args.property} no puede ser mayor que ${relatedProperty}`;
  }
}

/** Valida que la propiedad no supere a otra propiedad numérica del mismo DTO. */
export function IsNotGreaterThan(
  relatedProperty: string,
  options?: ValidationOptions,
): (object: object, propertyName: string) => void {
  return (object: object, propertyName: string): void => {
    registerDecorator({
      name: 'isNotGreaterThan',
      target: object.constructor,
      propertyName,
      options,
      constraints: [relatedProperty],
      validator: IsNotGreaterThanConstraint,
    });
  };
}
