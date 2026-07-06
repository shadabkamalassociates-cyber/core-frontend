"use client";

import { useEffect, useState } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  fetchInquiriesPaginated,
  deleteInquiry,
  setCurrentInquiry,
} from "@/store/slices/inquiriesSlice";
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
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Trash2, Eye } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type InquiryDomain =
  | "Real Estate"
  | "Legal Services"
  | "Documentation Services"
  | "Homestay";

const DOMAIN_FILTER_OPTIONS: Array<{ value: "all" | InquiryDomain; label: string }> = [
  { value: "all", label: "All Domains" },
  { value: "Real Estate", label: "Real Estate" },
  { value: "Legal Services", label: "Legal Services" },
  { value: "Documentation Services", label: "Documentation Services" },
  { value: "Homestay", label: "Homestay" },
];

export default function InquiriesPage() {
  const dispatch = useAppDispatch();
  const { inquiries, currentInquiry, loading, pagination } = useAppSelector(
    (state) => state.inquiries
  );
  const [page, setPage] = useState(1);
  const [selectedDomain, setSelectedDomain] = useState<"all" | InquiryDomain>("all");
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);

  useEffect(() => {
    dispatch(
      fetchInquiriesPaginated({
        page,
        domain: selectedDomain === "all" ? undefined : selectedDomain,
      })
    ).catch((error: any) => {
      toast.error(error.message || "Failed to fetch inquiries.");
    });
  }, [dispatch, page, selectedDomain]);

  const confirmDelete = async (id: string) => {
    try {
      await dispatch(deleteInquiry(id)).unwrap();
      toast.success("Inquiry deleted successfully");
      await dispatch(
        fetchInquiriesPaginated({
          page,
          domain: selectedDomain === "all" ? undefined : selectedDomain,
        })
      ).unwrap();
    } catch (error: any) {
      toast.error(error || error?.message || "Failed to delete inquiry");
    }
  };

  const handleDelete = (id: string) => {
    toast("Delete this inquiry?", {
      description: "This action cannot be undone.",
      action: {
        label: "Delete",
        onClick: () => void confirmDelete(id),
      },
      cancel: {
        label: "Cancel",
        onClick: () => {},
      },
      duration: 6000,
    });
  };

  const handleView = (inquiry: any) => {
    dispatch(setCurrentInquiry(inquiry));
    setIsViewDialogOpen(true);
  };

  const handleDomainChange = (value: string) => {
    setSelectedDomain(value as "all" | InquiryDomain);
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <h1 className="text-3xl font-bold">Inquiries</h1>
        <div className="w-full sm:w-[260px]">
          <p className="mb-2 text-sm text-muted-foreground">Filter by domain</p>
          <Select value={selectedDomain} onValueChange={handleDomainChange}>
            <SelectTrigger>
              <SelectValue placeholder="Select domain" />
            </SelectTrigger>
            <SelectContent>
              {DOMAIN_FILTER_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-2">Date</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>Subject</TableHead>
              <TableHead>Message</TableHead>
              <TableHead className="text-right pr-5">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center">
                  Loading...
                </TableCell>
              </TableRow>
            ) : inquiries.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center">
                  No inquiries found
                </TableCell>
              </TableRow>
            ) : (
              inquiries.map((inquiry) => (
                <TableRow key={inquiry.id}>
                  <TableCell className="max-w-[40px] truncate">
                    {inquiry.created_at
                      ? new Date(inquiry.created_at).toLocaleDateString()
                      : "N/A"}
                  </TableCell>
                  <TableCell className="max-w-[60px] font-medium">{inquiry.full_name}</TableCell>
                  <TableCell className="max-w-[100px] truncate">{inquiry.email}</TableCell>
                  <TableCell className="max-w-[50px] truncate">{inquiry.phone || "—"}</TableCell>
                  <TableCell className="max-w-[200px] truncate">{inquiry.subject}</TableCell>
                  <TableCell className="max-w-[280px] truncate">{inquiry.message}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleView(inquiry)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(inquiry.id)}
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

      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Inquiry Details</DialogTitle>
            <DialogDescription>
              View the complete inquiry information
            </DialogDescription>
          </DialogHeader>
          {currentInquiry && (
            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Contact</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div><strong>Name:</strong> {currentInquiry.full_name}</div>
                  <div><strong>Email:</strong> {currentInquiry.email}</div>
                  <div><strong>Phone:</strong> {currentInquiry.phone || "—"}</div>
                  {currentInquiry.domain && (
                    <div><strong>Domain:</strong> {currentInquiry.domain}</div>
                  )}
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Subject</CardTitle>
                </CardHeader>
                <CardContent>
                  <p>{currentInquiry.subject}</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Message</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="whitespace-pre-wrap">{currentInquiry.message}</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Date</CardTitle>
                </CardHeader>
                <CardContent>
                  {currentInquiry.created_at
                    ? new Date(currentInquiry.created_at).toLocaleString()
                    : "N/A"}
                </CardContent>
              </Card>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
