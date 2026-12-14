import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { products as initialProducts, type Product } from '../data/mockData';

type ProductUpdate = Partial<Omit<Product, 'id' | 'sku'>>;

interface ProductCatalogContextValue {
  products: Product[];
  updateProduct: (productId: string, updates: ProductUpdate) => void;
}

const ProductCatalogContext = createContext<ProductCatalogContextValue | null>(null);

export function ProductCatalogProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[]>(initialProducts);

  const updateProduct = useCallback((productId: string, updates: ProductUpdate) => {
    setProducts((currentProducts) =>
      currentProducts.map((product) =>
        product.id === productId ? { ...product, ...updates } : product,
      ),
    );
  }, []);

  const value = useMemo(
    () => ({ products, updateProduct }),
    [products, updateProduct],
  );

  return (
    <ProductCatalogContext.Provider value={value}>
      {children}
    </ProductCatalogContext.Provider>
  );
}

export function useProductCatalog() {
  const context = useContext(ProductCatalogContext);

  if (!context) {
    throw new Error('useProductCatalog must be used within ProductCatalogProvider.');
  }

  return context;
}
