import { ImageWithFallback } from './figma/ImageWithFallback';
import { cn } from './ui/utils';

interface ProductIdentifier {
  label: string;
  value: string;
}

interface ProductIdentityProps {
  name: string;
  sku?: string;
  attributes?: Record<string, string>;
  image?: string;
  showImage?: boolean;
  imageSize?: 'sm' | 'md' | 'lg';
  identifiers?: ProductIdentifier[];
  className?: string;
  nameClassName?: string;
  attributesClassName?: string;
}

const imageSizeClasses = {
  sm: 'h-9 w-9 rounded-lg',
  md: 'h-12 w-12 rounded-lg',
  lg: 'h-16 w-16 rounded-lg',
};

export const formatProductAttributes = (attributes?: Record<string, string>) =>
  attributes && Object.keys(attributes).length > 0
    ? Object.values(attributes).join(' · ')
    : 'Standard variant';

export function ProductIdentity({
  name,
  sku,
  attributes,
  image,
  showImage = false,
  imageSize = 'md',
  identifiers = [],
  className,
  nameClassName,
  attributesClassName,
}: ProductIdentityProps) {
  const visibleIdentifiers = [
    ...(sku ? [{ label: 'SKU', value: sku }] : []),
    ...identifiers.filter((identifier) => identifier.value),
  ];

  return (
    <div className={cn('flex min-w-0 items-center gap-3', className)}>
      {showImage && image ? (
        <ImageWithFallback
          src={image}
          alt={name}
          className={cn(
            'shrink-0 bg-muted object-cover',
            imageSizeClasses[imageSize],
          )}
        />
      ) : null}
      <div className="min-w-0">
        <div
          className={cn(
            'truncate text-sm font-semibold text-foreground',
            nameClassName,
          )}
          title={name}
        >
          {name}
        </div>
        {attributes ? (
          <div
            className={cn(
              'mt-0.5 truncate text-xs font-semibold text-primary',
              attributesClassName,
            )}
            title={formatProductAttributes(attributes)}
          >
            {formatProductAttributes(attributes)}
          </div>
        ) : null}
        {visibleIdentifiers.length > 0 ? (
          <div className="mt-1 flex min-w-0 flex-wrap gap-x-2 gap-y-0.5 font-mono text-xs text-muted-foreground">
            {visibleIdentifiers.map((identifier) => (
              <span
                key={`${identifier.label}-${identifier.value}`}
                className="max-w-full truncate"
                title={`${identifier.label} ${identifier.value}`}
              >
                {identifier.label} {identifier.value}
              </span>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
