import { redirect } from 'react-router';
import { callTrpc } from '~/utils/trpc.server';
import { AppSidebar } from '~/components/app-sidebar';
import { SiteHeader } from '~/components/site-header';
import { SidebarInset, SidebarProvider } from '~/components/ui/sidebar';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '~/components/ui/card';
import { Button } from '~/components/ui/button';
import { Badge } from '~/components/ui/badge';
import { AspectRatio } from '~/components/ui/aspect-ratio';
import { Box, Cuboid, Eye } from 'lucide-react';
import type { Route } from './+types/products';
import { useState, lazy, Suspense } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '~/components/ui/dialog';

const ModelViewer = lazy(() => import('~/components/model-viewer.client').then(m => ({ default: m.ModelViewer })));

export async function loader({ request }: Route.LoaderArgs) {
  const caller = await callTrpc(request);
  const { isSignedIn, user } = await caller.auth.me();

  if (!isSignedIn) {
    return redirect('/login');
  }

  const { products } = await caller.product.getProductsPageProps();

  return { user, products };
}

export default function ProductsPage({ loaderData }: Route.ComponentProps) {
  const { products } = loaderData;
  const [selectedProduct, setSelectedProduct] = useState<typeof products[0] | null>(null);

  return (
    <SidebarProvider
      style={{
        "--sidebar-width": "16rem",
        "--header-height": "3.5rem",
      } as React.CSSProperties}
    >
      <AppSidebar variant="inset" />
      <SidebarInset>
        <SiteHeader title="Products" />
        <div className="flex flex-1 flex-col p-6 gap-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {products.length === 0 ? (
              <div className="col-span-full flex flex-col items-center justify-center py-12 text-muted-foreground">
                <Box className="h-12 w-12 mb-4 opacity-20" />
                <p>No products found.</p>
              </div>
            ) : (
              products.map((product) => (
                <Card key={product.id} className="overflow-hidden flex flex-col h-full hover:shadow-md transition-shadow">
                  <div className="p-0 cursor-pointer" onClick={() => setSelectedProduct(product)}>
                    <AspectRatio ratio={4/3} className="bg-muted">
                      <img 
                        src={product.thumbnailUrl} 
                        alt={product.name}
                        className="object-cover w-full h-full"
                      />
                    </AspectRatio>
                  </div>
                  <CardHeader className="p-4 pb-2">
                    <div className="flex justify-between items-start gap-2">
                      <CardTitle className="text-base line-clamp-1" title={product.name}>
                        {product.name}
                      </CardTitle>
                      <Badge variant="secondary" className="shrink-0">
                        ${product.price}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="p-4 pt-0 flex-1">
                    <div className="text-xs text-muted-foreground flex flex-col gap-1">
                      <div className="flex items-center gap-1">
                        <Cuboid className="h-3 w-3" />
                        <span>
                          {product.dimensions.width}" × {product.dimensions.height}" × {product.dimensions.depth}"
                        </span>
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter className="p-4 pt-0">
                    <Button 
                      variant="outline" 
                      className="w-full text-xs h-8 gap-2"
                      onClick={() => setSelectedProduct(product)}
                    >
                      <Eye className="w-3 h-3" />
                      View in AR
                    </Button>
                  </CardFooter>
                </Card>
              ))
            )}
          </div>
        </div>

        <Dialog open={!!selectedProduct} onOpenChange={(open) => !open && setSelectedProduct(null)}>
          <DialogContent className="sm:max-w-3xl max-h-[90vh] flex flex-col">
            <DialogHeader>
              <DialogTitle>{selectedProduct?.name}</DialogTitle>
            </DialogHeader>
            <div className="flex-1 w-full min-h-[400px] bg-muted/20 rounded-lg overflow-hidden relative">
              {selectedProduct && (
                <Suspense fallback={<div className="absolute inset-0 flex items-center justify-center">Loading 3D Viewer...</div>}>
                  <ModelViewer 
                    src={selectedProduct.model3DUrl} 
                    poster={selectedProduct.thumbnailUrl}
                    alt={selectedProduct.name}
                  />
                </Suspense>
              )}
            </div>
            <div className="text-sm text-muted-foreground text-center">
              Use your mouse to rotate and zoom. On mobile, tap the AR button to view in your room.
            </div>
          </DialogContent>
        </Dialog>
      </SidebarInset>
    </SidebarProvider>
  );
}
