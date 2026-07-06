"use client";

import { useEffect, useState } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  fetchLocalitiesPaginated,
  deleteLocality,
} from "@/store/slices/localitiesSlice";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { LocalityForm } from "@/components/admin/LocalityForm";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";

export default function LocalitiesPage() {
  const dispatch = useAppDispatch();
  const { localities, loading, pagination } = useAppSelector(
    (state) => state.localities
  );
  const [page, setPage] = useState(1);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingLocality, setEditingLocality] = useState<any>(null);

  useEffect(() => {
    dispatch(fetchLocalitiesPaginated({ page, limit: 10 })).catch((error: any) => {
      toast.error(error.message || "Failed to fetch localities");
    });
  }, [dispatch, page]);

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this locality?")) {
      try {
        const result = await dispatch(deleteLocality(id));
        if (deleteLocality.fulfilled.match(result)) {
          toast.success("Locality deleted successfully");
          dispatch(fetchLocalitiesPaginated({ page, limit: 10 }));
        } else {
          const errorMsg = result.payload as string || "Failed to delete locality";
          toast.error(errorMsg);
        }
      } catch (error: any) {
        toast.error(error.message || "Failed to delete locality");
      }
    }
  };

  const handleEdit = (locality: any) => {
    setEditingLocality(locality);
    setIsDialogOpen(true);
  };

  const handleCreate = () => {
    setEditingLocality(null);
    setIsDialogOpen(true);
  };

  const handleDialogClose = () => {
    setIsDialogOpen(false);
    setEditingLocality(null);
    dispatch(fetchLocalitiesPaginated({ page, limit: 10 }));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Localities</h1>
          <p className="text-muted-foreground">
            Manage all your localities from here
          </p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={handleCreate}>
              <Plus className="mr-2 h-4 w-4" />
              Add Locality
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editingLocality ? "Edit Locality" : "Create New Locality"}
              </DialogTitle>
              <DialogDescription>
                {editingLocality
                  ? "Update the locality details below"
                  : "Fill in the details to create a new locality"}
              </DialogDescription>
            </DialogHeader>
            <LocalityForm
              locality={editingLocality}
              onSuccess={handleDialogClose}
            />
          </DialogContent>
        </Dialog>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Slug</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center">
                  Loading...
                </TableCell>
              </TableRow>
            ) : localities.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center">
                  No localities found
                </TableCell>
              </TableRow>
            ) : (
              localities.map((locality) => (
                <TableRow key={locality.id}>
                  <TableCell className="font-medium">{locality.name}</TableCell>
                  <TableCell>{locality.slug || "N/A"}</TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        locality.is_active ? "default" : "destructive"
                      }
                    >
                      {locality.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleEdit(locality)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(locality.id)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between">
          <div className="text-sm text-muted-foreground">
            Page {page} of {pagination.totalPages}
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              disabled={page === pagination.totalPages}
              onClick={() => setPage(page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
