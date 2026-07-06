"use client";

import { useEffect, useState } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  fetchPropertiesPaginated,
  applyFiltersAndPaginate,
  setPropertyFilter,
  setPropertyPage,
  clearPropertyFilters,
  type PropertyFilters,
} from "@/store/slices/propertiesSlice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Plus, Pencil, Trash2, FilterX } from "lucide-react";
import { PropertyForm } from "@/components/admin/PropertyForm";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";

const PROPERTY_TYPES = ["apartment", "house", "villa", "plot", "commercial"];
const LISTING_TYPES = ["sale", "rent"];

export default function PropertiesPage() {
  const dispatch = useAppDispatch();
  const { properties, loading, pagination, error, allProperties, filters, page } = useAppSelector(
    (state) => state.properties
  );
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingProperty, setEditingProperty] = useState<any>(null);
  const hasCachedData = allProperties.length > 0;

  // Initial fetch on mount
  useEffect(() => {
    dispatch(fetchPropertiesPaginated({ page: 1, limit: 10, filters: {} }));
  }, [dispatch]);

  // Client-side filter/pagination when we have cached data - instant, no loading
  useEffect(() => {
    if (hasCachedData) {
      dispatch(applyFiltersAndPaginate({ limit: 10 }));
    }
  }, [dispatch, hasCachedData, filters, page]);

  const handleFilterChange = (key: keyof PropertyFilters, value: string | number | undefined) => {
    dispatch(setPropertyFilter({ key, value }));
  };

  const clearFilters = () => {
    dispatch(clearPropertyFilters());
  };

  const hasActiveFilters = Object.keys(filters).some(
    (k) => filters[k as keyof PropertyFilters] != null && filters[k as keyof PropertyFilters] !== ""
  );

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this property?")) {
      try {
        toast.error("Property deletion is not supported by the backend API");
      } catch (error: any) {
        toast.error(error.message || "Failed to delete property");
      }
    }
  };

  const handleEdit = (property: any) => {
    setEditingProperty(property);
    setIsDialogOpen(true);
  };

  const handleCreate = () => {
    setEditingProperty(null);
    setIsDialogOpen(true);
  };

  const handleDialogClose = () => {
    setIsDialogOpen(false);
    setEditingProperty(null);
    // Refetch to get fresh data after create/update
    dispatch(fetchPropertiesPaginated({ page: 1, limit: 10, filters: {} }));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Properties</h1>
          <p className="text-muted-foreground">
            Manage all your properties from here
          </p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={handleCreate}>
              <Plus className="mr-2 h-4 w-4" />
              Add Property
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col overflow-hidden p-0 gap-0 [&>button]:z-10">
            <DialogHeader className="shrink-0 border-b bg-background px-6 py-4 pr-12">
              <DialogTitle>
                {editingProperty ? "Edit Property" : "Create New Property"}
              </DialogTitle>
              <DialogDescription>
                {editingProperty
                  ? "Update the property details below"
                  : "Fill in the details to create a new property"}
              </DialogDescription>
            </DialogHeader>
            <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
              <PropertyForm
                property={editingProperty}
                onSuccess={handleDialogClose}
              />
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="rounded-md border min-h-[400px]">
        <div className="flex items-center justify-between px-4 py-2 border-b bg-muted/30">
          <span className="text-sm text-muted-foreground">
            {hasActiveFilters ? "Filters active" : "No filters"}
          </span>
          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              <FilterX className="h-4 w-4 mr-1" />
              Clear filters
            </Button>
          )}
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Listing Type</TableHead>
              <TableHead>Price</TableHead>
              <TableHead>Locality</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Featured</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
            <TableRow className="bg-muted/20 hover:bg-muted/20">
              <TableHead className="p-2">
                <Input
                  placeholder="Filter title..."
                  value={filters.title ?? ""}
                  onChange={(e) => handleFilterChange("title", e.target.value || undefined)}
                  className="h-8 text-sm"
                />
              </TableHead>
              <TableHead className="p-2">
                <Select
                  value={filters.property_type ?? "all"}
                  onValueChange={(v) => handleFilterChange("property_type", v === "all" ? undefined : v)}
                >
                  <SelectTrigger className="h-8 text-sm w-full">
                    <SelectValue placeholder="All types" />
                  </SelectTrigger>
                  <SelectContent position="popper">
                    <SelectItem value="all">All types</SelectItem>
                    {PROPERTY_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t.charAt(0).toUpperCase() + t.slice(1)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </TableHead>
              <TableHead className="p-2">
                <Select
                  value={filters.listing_type ?? "all"}
                  onValueChange={(v) => handleFilterChange("listing_type", v === "all" ? undefined : v)}
                >
                  <SelectTrigger className="h-8 text-sm w-full">
                    <SelectValue placeholder="All" />
                  </SelectTrigger>
                  <SelectContent position="popper">
                    <SelectItem value="all">All</SelectItem>
                    {LISTING_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t.charAt(0).toUpperCase() + t.slice(1)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </TableHead>
              <TableHead className="p-2">
                <div className="flex gap-1">
                  <Input
                    type="number"
                    placeholder="Min"
                    value={filters.min_price ?? ""}
                    onChange={(e) => {
                      const v = e.target.value;
                      handleFilterChange("min_price", v ? Number(v) : undefined);
                    }}
                    className="h-8 text-sm w-20"
                  />
                  <Input
                    type="number"
                    placeholder="Max"
                    value={filters.max_price ?? ""}
                    onChange={(e) => {
                      const v = e.target.value;
                      handleFilterChange("max_price", v ? Number(v) : undefined);
                    }}
                    className="h-8 text-sm w-20"
                  />
                </div>
              </TableHead>
              <TableHead className="p-2">
                <Input
                  placeholder="Filter locality..."
                  value={filters.locality ?? ""}
                  onChange={(e) => handleFilterChange("locality", e.target.value || undefined)}
                  className="h-8 text-sm"
                />
              </TableHead>
              <TableHead className="p-2">
                <Select
                  value={filters.status ?? "all"}
                  onValueChange={(v) => handleFilterChange("status", v === "all" ? undefined : v as "active" | "inactive")}
                >
                  <SelectTrigger className="h-8 text-sm w-full">
                    <SelectValue placeholder="All" />
                  </SelectTrigger>
                  <SelectContent position="popper">
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </TableHead>
              <TableHead className="p-2">
                <Select
                  value={filters.is_featured ?? "all"}
                  onValueChange={(v) => handleFilterChange("is_featured", v === "all" ? undefined : v as "yes" | "no")}
                >
                  <SelectTrigger className="h-8 text-sm w-full">
                    <SelectValue placeholder="All" />
                  </SelectTrigger>
                  <SelectContent position="popper">
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="yes">Featured</SelectItem>
                    <SelectItem value="no">Not Featured</SelectItem>
                  </SelectContent>
                </Select>
              </TableHead>
              <TableHead className="p-2 text-right" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading && !hasCachedData ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-12">
                  Loading...
                </TableCell>
              </TableRow>
            ) : properties.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-12">
                  No properties found
                </TableCell>
              </TableRow>
            ) : (
              properties.map((property) => {
                // Helper to safely get locality name
                // Backend returns locality as object {id, name} from getProperties endpoint
                const getLocalityName = () => {
                  // Check if locality is an object with name property
                  if (property.locality && typeof property.locality === 'object' && 'name' in property.locality) {
                    return (property.locality as { name?: string }).name || "N/A";
                  }
                  // Fallback to direct locality_name property
                  if ((property as any).locality_name) {
                    return (property as any).locality_name;
                  }
                  // If locality is a string, use it directly
                  if (typeof property.locality === 'string') {
                    return property.locality;
                  }
                  return "N/A";
                };

                return (
                  <TableRow key={property.id}>
                    <TableCell className="font-medium">{property.title}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{property.property_type}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{property.listing_type}</Badge>
                    </TableCell>
                    <TableCell>₹{property.price?.toLocaleString()}</TableCell>
                    <TableCell>{getLocalityName()}</TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          property.is_active ? "default" : "destructive"
                        }
                      >
                        {property.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={property.is_featured ? "default" : "outline"}>
                        {property.is_featured ? "Yes" : "No"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleEdit(property)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(property.id)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {(pagination.totalPages > 1 || hasActiveFilters) && (
        <div className="flex items-center justify-between">
          <div className="text-sm text-muted-foreground">
            {hasActiveFilters && (
              <span className="mr-2">{pagination.total} result{pagination.total !== 1 ? "s" : ""}</span>
            )}
            Page {page} of {pagination.totalPages || 1}
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              disabled={page === 1}
              onClick={() => dispatch(setPropertyPage(page - 1))}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              disabled={page === pagination.totalPages}
              onClick={() => dispatch(setPropertyPage(page + 1))}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
