"use client";

import { useForm } from "react-hook-form";
import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useAppDispatch } from "@/store/hooks";
import { createLocality, updateLocality } from "@/store/slices/localitiesSlice";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Locality } from "@/store/slices/localitiesSlice";

const localitySchema = z.object({
  name: z.string().min(1, "Name is required"),
  slug: z.string().optional(),
  state: z.string().optional(),
  description: z.string().optional(),
  featured_image: z.string().optional(),
  is_active: z.boolean().optional(),
  properties_count: z.number().optional(),
  meta_title: z.string().optional(),
  meta_description: z.string().optional(),
});

type LocalityFormValues = z.infer<typeof localitySchema>;

interface LocalityFormProps {
  locality?: Locality | null;
  onSuccess: () => void;
}

export function LocalityForm({ locality, onSuccess }: LocalityFormProps) {
  const dispatch = useAppDispatch();

  const form = useForm<LocalityFormValues>({
    resolver: zodResolver(localitySchema),
    defaultValues: {
      name: locality?.name || "",
      slug: locality?.slug || "",
      state: locality?.state || "",
      description: locality?.description || "",
      featured_image: locality?.featured_image || "",
      is_active: locality?.is_active ?? true,
      properties_count: locality?.properties_count ?? 0,
      meta_title: locality?.meta_title || "",
      meta_description: locality?.meta_description || "",
    },
  });

  // Reset form when locality changes (for edit mode)
  useEffect(() => {
    if (locality) {
      form.reset({
        name: locality.name || "",
        slug: locality.slug || "",
        state: locality.state || "",
        description: locality.description || "",
        featured_image: locality.featured_image || "",
        is_active: locality.is_active ?? true,
        properties_count: locality.properties_count ?? 0,
        meta_title: locality.meta_title || "",
        meta_description: locality.meta_description || "",
      });
    } else {
      form.reset({
        name: "",
        slug: "",
        state: "",
        description: "",
        featured_image: "",
        is_active: true,
        properties_count: 0,
        meta_title: "",
        meta_description: "",
      });
    }
  }, [locality, form]);

  const onSubmit = async (data: LocalityFormValues) => {
    try {
      if (locality?.id) {
        const result = await dispatch(updateLocality({ ...data, id: locality.id }));
        
        if (updateLocality.fulfilled.match(result)) {
          toast.success("Locality updated successfully");
          onSuccess();
        } else {
          const errorMsg = result.payload as string || "Failed to update locality";
          toast.error(errorMsg);
        }
      } else {
        const result = await dispatch(createLocality(data));
        
        if (createLocality.fulfilled.match(result)) {
          toast.success("Locality created successfully");
          onSuccess();
        } else {
          const errorMsg = result.payload as string || "Failed to create locality";
          toast.error(errorMsg);
        }
      }
    } catch (error: any) {
      toast.error(error.message || "Failed to save locality");
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Name *</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="slug"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Slug</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="state"
          render={({ field }) => (
            <FormItem>
              <FormLabel>State</FormLabel>
              <FormControl>
                <Input {...field} placeholder="e.g., Delhi, Maharashtra" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description</FormLabel>
              <FormControl>
                <Textarea {...field} rows={4} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="featured_image"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Featured Image URL</FormLabel>
              <FormControl>
                <Input {...field} placeholder="https://..." />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="meta_title"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Meta Title</FormLabel>
                <FormControl>
                  <Input {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="properties_count"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Properties Count</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    {...field}
                    onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                    value={field.value || 0}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="meta_description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Meta Description</FormLabel>
              <FormControl>
                <Textarea {...field} rows={2} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="is_active"
          render={({ field }) => (
            <FormItem className="flex flex-row items-center space-x-3 space-y-0">
              <FormControl>
                <input
                  type="checkbox"
                  checked={field.value}
                  onChange={field.onChange}
                />
              </FormControl>
              <FormLabel>Active</FormLabel>
            </FormItem>
          )}
        />

        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onSuccess}>
            Cancel
          </Button>
          <Button type="submit">
            {locality ? "Update" : "Create"}
          </Button>
        </div>
      </form>
    </Form>
  );
}
