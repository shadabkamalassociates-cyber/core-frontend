"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useAppDispatch } from "@/store/hooks";
import { createProperty, updateProperty } from "@/store/slices/propertiesSlice";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import apiClient, { getApiErrorMessage, localitiesAPI } from "@/lib/api";
import { Property } from "@/store/slices/propertiesSlice";
import { Badge } from "@/components/ui/badge";
import { X } from "lucide-react";

const propertySchema = z.object({
  title: z.string().min(1, "Title is required"),
  slug: z.string().min(1, "Slug is required"),
  description: z.string().optional(),
  property_type: z.string().min(1, "Property type is required"),
  listing_type: z.string().min(1, "Listing type is required"),
  status: z.string().min(1, "Status is required"),
  address: z.string().optional(),
  locality: z.string().optional(), // Display only, not sent to backend
  locality_id: z.string().min(1, "Locality is required"),
  latitude: z.string().optional(),
  longitude: z.string().optional(),
  bedrooms: z.string().optional(),
  bathrooms: z.string().optional(),
  area_sqft: z.string().optional(),
  floor_number: z.string().optional(),
  total_floors: z.string().optional(),
  property_age_years: z.string().optional(),
  furnishing_status: z.string().optional(),
  price: z.string().min(1, "Price is required"),
  rent_amount: z.string().optional(),
  maintenance_charges: z.string().optional(),
  security_deposit: z.string().optional(),
  images: z.string().optional(),
  featured_image: z.string().optional(),
  contact_name: z.string().optional(),
  contact_phone: z.string().min(1, "Contact phone is required"),
  contact_email: z.string().email().optional().or(z.literal("")),
  landmark: z.string().optional(),
  facing: z.string().optional(),
  parking_available: z.boolean().optional(),
  parking_count: z.string().optional(),
  ownership_type: z.string().optional(),
  rera_number: z.string().optional(),
  available_from: z.string().optional(),
  lease_duration_months: z.string().optional(),
  is_featured: z.boolean().optional(),
  is_active: z.boolean().optional(),
  amenities: z.array(z.string()).min(1, "At least one amenity is required"),
});

type PropertyFormValues = z.infer<typeof propertySchema>;

interface PropertyFormProps {
  property?: Property | null;
  onSuccess: () => void;
}

export function PropertyForm({ property, onSuccess }: PropertyFormProps) {
  const dispatch = useAppDispatch();
  const [localities, setLocalities] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [featuredImageFile, setFeaturedImageFile] = useState<File | null>(null);
  const [featuredImagePreview, setFeaturedImagePreview] = useState<string | null>(null);
  const [featuredImageError, setFeaturedImageError] = useState<string | null>(null);
  const [featuredImageLoading, setFeaturedImageLoading] = useState(false);
  const [imagesFiles, setImagesFiles] = useState<File[]>([]);
  const [imagesPreviews, setImagesPreviews] = useState<string[]>([]);

  const MAX_IMAGE_SIZE_MB = 5;
  const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

  // Use blob URL for preview (avoids storing huge base64 in state which can crash the modal)
  useEffect(() => {
    if (!featuredImageFile) {
      setFeaturedImagePreview(null);
      setFeaturedImageError(null);
      setFeaturedImageLoading(false);
      return;
    }
    const url = URL.createObjectURL(featuredImageFile);
    setFeaturedImagePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [featuredImageFile]);

  useEffect(() => {
    if (!imagesFiles.length) {
      setImagesPreviews([]);
      return;
    }

    const urls = imagesFiles.map((file) => URL.createObjectURL(file));
    setImagesPreviews(urls);

    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [imagesFiles]);

  const validateLocalImage = (file: File) =>
    new Promise<void>((resolve, reject) => {
      const previewUrl = URL.createObjectURL(file);
      const img = new Image();

      img.onload = () => {
        URL.revokeObjectURL(previewUrl);
        resolve();
      };

      img.onerror = () => {
        URL.revokeObjectURL(previewUrl);
        reject(new Error("Image preview failed"));
      };

      img.src = previewUrl;
    });


  // Extract locality string - could be direct string or object with name
  const getLocalityString = () => {
    if (!property) return "";
    if (typeof property.locality === "string") return property.locality;
    if (property.locality && typeof property.locality === "object" && "name" in property.locality) {
      return (property.locality as any).name;
    }
    return "";
  };

  // Extract locality_id - could be direct or from locality object
  const getLocalityId = () => {
    if (!property) return "";
    if (property.locality_id) return property.locality_id;
    // Check if locality is an object with id
    if (property.locality && typeof property.locality === "object" && "id" in property.locality) {
      return (property.locality as any).id;
    }
    return "";
  };

  // Get amenities from property - it's already an array from backend
  const getAmenities = (): string[] => {
    if (!property?.amenities) return [];
    return Array.isArray(property.amenities) ? property.amenities : [];
  };

  const initialAmenities = getAmenities();

  const form = useForm<PropertyFormValues>({
    resolver: zodResolver(propertySchema),
    defaultValues: {
      title: property?.title || "",
      slug: property?.slug || "",
      description: property?.description || "",
      property_type: property?.property_type || "",
      listing_type: property?.listing_type || "",
      status: property?.status || "available",
      address: property?.address || "",
      locality: getLocalityString(),
      locality_id: getLocalityId(),
      latitude: property?.latitude?.toString() || "",
      longitude: property?.longitude?.toString() || "",
      bedrooms: property?.bedrooms?.toString() || "",
      bathrooms: property?.bathrooms?.toString() || "",
      area_sqft: property?.area_sqft?.toString() || "",
      floor_number: property?.floor_number?.toString() || "",
      total_floors: property?.total_floors?.toString() || "",
      property_age_years: property?.property_age_years?.toString() || "",
      furnishing_status: property?.furnishing_status || "",
      price: property?.price?.toString() || "",
      rent_amount: property?.rent_amount?.toString() || "",
      maintenance_charges: property?.maintenance_charges?.toString() || "",
      security_deposit: property?.security_deposit?.toString() || "",
      images: Array.isArray(property?.images)
        ? property.images.join(",")
        : property?.images || "",
      featured_image: property?.featured_image || "",
      contact_name: property?.contact_name || "",
      contact_phone: property?.contact_phone || "",
      contact_email: property?.contact_email || "",
      landmark: property?.landmark || "",
      facing: property?.facing || "",
      parking_available: property?.parking_available || false,
      parking_count: property?.parking_count?.toString() || "",
      ownership_type: property?.ownership_type || "",
      rera_number: property?.rera_number || "",
      available_from: property?.available_from ? new Date(property.available_from).toISOString().split('T')[0] : "",
      lease_duration_months: property?.lease_duration_months?.toString() || "",
      is_featured: property?.is_featured || false,
      is_active: property?.is_active ?? true,
      amenities: initialAmenities,
    },
  });

  // Auto-generate slug from title (using `-` as separator).
  // If the user manually edits slug, we stop auto-overwriting.
  const slugify = (input: string) =>
    input
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");

  useEffect(() => {
    const subscription = form.watch((value, { name }) => {
      if (name !== "title") return;

      const title = (value as PropertyFormValues | undefined)?.title ?? "";
      const nextSlug = slugify(title);

      const slugFieldState = form.getFieldState("slug");
      if (slugFieldState.isDirty) return;

      const currentSlug = form.getValues("slug");
      if (currentSlug === nextSlug) return;

      form.setValue("slug", nextSlug, { shouldValidate: true, shouldDirty: false });
    });

    return () => subscription.unsubscribe();
  }, [form]);

  // Reset form and file state when property changes (for edit mode)
  useEffect(() => {
    setFeaturedImageFile(null);
    setImagesFiles([]);
    if (property) {
      const localityString = getLocalityString();
      const localityIdValue = getLocalityId();
      const propertyAmenities = Array.isArray(property.amenities) ? property.amenities : [];

      form.reset({
        title: property.title || "",
        slug: property.slug || "",
        description: property.description || "",
        property_type: property.property_type || "",
        listing_type: property.listing_type || "",
        status: property.status || "available",
        address: property.address || "",
        locality: localityString,
        locality_id: localityIdValue,
        latitude: property.latitude?.toString() || "",
        longitude: property.longitude?.toString() || "",
        bedrooms: property.bedrooms?.toString() || "",
        bathrooms: property.bathrooms?.toString() || "",
        area_sqft: property.area_sqft?.toString() || "",
        floor_number: property.floor_number?.toString() || "",
        total_floors: property.total_floors?.toString() || "",
        property_age_years: property.property_age_years?.toString() || "",
        furnishing_status: property.furnishing_status || "",
        price: property.price?.toString() || "",
        rent_amount: property.rent_amount?.toString() || "",
        maintenance_charges: property.maintenance_charges?.toString() || "",
        security_deposit: property.security_deposit?.toString() || "",
        images: Array.isArray(property.images)
          ? property.images.join(",")
          : property.images || "",
        featured_image: property.featured_image || "",
        contact_name: property.contact_name || "",
        contact_phone: property.contact_phone || "",
        contact_email: property.contact_email || "",
        landmark: property.landmark || "",
        facing: property.facing || "",
        parking_available: property.parking_available || false,
        parking_count: property.parking_count?.toString() || "",
        ownership_type: property.ownership_type || "",
        rera_number: property.rera_number || "",
        available_from: property.available_from ? new Date(property.available_from).toISOString().split('T')[0] : "",
        lease_duration_months: property.lease_duration_months?.toString() || "",
        is_featured: property.is_featured || false,
        is_active: property.is_active ?? true,
        amenities: propertyAmenities,
      });
      
      // Force update the form field value to ensure it's set
      form.setValue("amenities", propertyAmenities, { shouldValidate: false, shouldDirty: false });
    } else {
      form.reset({
        amenities: [],
      });
      form.setValue("amenities", [], { shouldValidate: false, shouldDirty: false });
    }
  }, [property, form]);

  // Additional effect to ensure amenities are set when property changes (for dialog reopening)
  useEffect(() => {
    if (property?.id) {
      const propertyAmenities = Array.isArray(property.amenities) ? [...property.amenities] : [];
      const currentValue = form.getValues("amenities");
      const currentArray = Array.isArray(currentValue) ? [...currentValue] : [];
      
      // Only update if the values are different (create copies before sorting to avoid mutating read-only arrays)
      const sortedPropertyAmenities = [...propertyAmenities].sort();
      const sortedCurrentArray = [...currentArray].sort();
      
      if (JSON.stringify(sortedPropertyAmenities) !== JSON.stringify(sortedCurrentArray)) {
        form.setValue("amenities", propertyAmenities, { shouldValidate: false, shouldDirty: false });
      }
    }
  }, [property?.id, property?.amenities, form]);

  useEffect(() => {
    const fetchLocalities = async () => {
      try {
        const response = await localitiesAPI.getAll();
        const fetchedLocalities = response.data?.data || response.data || [];
        setLocalities(fetchedLocalities);
      } catch {
        setLocalities([]);
      }
    };
    fetchLocalities();
  }, []);

  const buildFormData = (data: PropertyFormValues) => {
    const fd = new FormData();
    const amenitiesArray = Array.isArray(data.amenities) ? data.amenities : [];
    const imagesUrls = data.images
      ? data.images.split(",").map((img) => img.trim()).filter(Boolean)
      : [];

    fd.append("title", data.title);
    fd.append("slug", data.slug);
    if (data.description) fd.append("description", data.description);
    fd.append("property_type", data.property_type);
    fd.append("listing_type", data.listing_type);
    fd.append("status", data.status || "available");
    fd.append("locality_id", data.locality_id);
    if (data.address) fd.append("address", data.address);
    fd.append("price", String(parseFloat(data.price)));
    if (data.rent_amount) fd.append("rent_amount", String(parseFloat(data.rent_amount)));
    if (data.maintenance_charges) fd.append("maintenance_charges", String(parseFloat(data.maintenance_charges)));
    if (data.security_deposit) fd.append("security_deposit", String(parseFloat(data.security_deposit)));
    if (data.bedrooms) fd.append("bedrooms", data.bedrooms);
    if (data.bathrooms) fd.append("bathrooms", data.bathrooms);
    if (data.area_sqft) fd.append("area_sqft", data.area_sqft);
    if (data.floor_number) fd.append("floor_number", data.floor_number);
    if (data.total_floors) fd.append("total_floors", data.total_floors);
    if (data.property_age_years) fd.append("property_age_years", data.property_age_years);
    if (data.furnishing_status) fd.append("furnishing_status", data.furnishing_status);
    fd.append("parking_available", String(data.parking_available ?? false));
    if (data.parking_count) fd.append("parking_count", data.parking_count);
    if (data.lease_duration_months) fd.append("lease_duration_months", data.lease_duration_months);
    if (data.latitude) fd.append("latitude", data.latitude);
    if (data.longitude) fd.append("longitude", data.longitude);
    if (data.contact_name) fd.append("contact_name", data.contact_name);
    fd.append("contact_phone", data.contact_phone);
    if (data.contact_email) fd.append("contact_email", data.contact_email);
    if (data.landmark) fd.append("landmark", data.landmark);
    if (data.facing) fd.append("facing", data.facing);
    if (data.ownership_type) fd.append("ownership_type", data.ownership_type);
    if (data.rera_number) fd.append("rera_number", data.rera_number);
    if (data.available_from) fd.append("available_from", data.available_from);
    fd.append("is_featured", String(data.is_featured ?? false));
    fd.append("is_active", String(data.is_active ?? true));
    fd.append("amenities", JSON.stringify(amenitiesArray));
    fd.append("amenity_ids", JSON.stringify(amenitiesArray));

    if (featuredImageFile) {
      fd.append("featured_image", featuredImageFile);
    } else if (data.featured_image) {
      fd.append("featured_image", data.featured_image);
    }

    if (imagesFiles.length > 0) {
      imagesFiles.forEach((file) => fd.append("images", file));
      if (imagesUrls.length > 0) {
        fd.append("images_existing", JSON.stringify(imagesUrls));
      }
    } else if (imagesUrls.length > 0) {
      fd.append("images", JSON.stringify(imagesUrls));
    }

    return fd;
  };

  const onSubmit = async (data: PropertyFormValues) => {
    setLoading(true);
    try {
      const hasFiles = featuredImageFile || imagesFiles.length > 0;
      const useFormData = hasFiles;

      if (useFormData) {
        const fd = buildFormData(data);
        if (property?.id) {
          fd.append("id", property.id);
          const result = await dispatch(updateProperty(fd));
          if (updateProperty.fulfilled.match(result)) {
            toast.success("Property updated successfully");
            setFeaturedImageFile(null);
            setImagesFiles([]);
            onSuccess();
          } else {
            toast.error((result.payload as string) || "Failed to update property");
          }
        } else {
          await apiClient.post("https://backend.kamalhousing.com/api/property/create", fd);
          toast.success("Property created successfully");
          setFeaturedImageFile(null);
          setImagesFiles([]);
          onSuccess();
        }
      } else {
        const amenitiesArray = Array.isArray(data.amenities) ? data.amenities : [];
        const { locality, ...rest } = data;
        const payload: any = {
          ...rest,
          amenity_ids: amenitiesArray,
          price: parseFloat(data.price),
          rent_amount: data.rent_amount ? parseFloat(data.rent_amount) : undefined,
          maintenance_charges: data.maintenance_charges ? parseFloat(data.maintenance_charges) : undefined,
          security_deposit: data.security_deposit ? parseFloat(data.security_deposit) : undefined,
          bedrooms: data.bedrooms ? parseInt(data.bedrooms) : undefined,
          bathrooms: data.bathrooms ? parseInt(data.bathrooms) : undefined,
          area_sqft: data.area_sqft ? parseInt(data.area_sqft) : undefined,
          floor_number: data.floor_number ? parseInt(data.floor_number) : undefined,
          total_floors: data.total_floors ? parseInt(data.total_floors) : undefined,
          property_age_years: data.property_age_years ? parseInt(data.property_age_years) : undefined,
          parking_available: data.parking_available ?? false,
          parking_count: data.parking_count ? parseInt(data.parking_count) : undefined,
          lease_duration_months: data.lease_duration_months ? parseInt(data.lease_duration_months) : undefined,
          latitude: data.latitude ? parseFloat(data.latitude) : undefined,
          longitude: data.longitude ? parseFloat(data.longitude) : undefined,
          images: data.images ? data.images.split(",").map((img) => img.trim()).filter(Boolean) : [],
          available_from: data.available_from || undefined,
        };

        if (property?.id) {
          const result = await dispatch(updateProperty({ ...payload, id: property.id }));
          if (updateProperty.fulfilled.match(result)) {
            toast.success("Property updated successfully");
            onSuccess();
          } else {
            toast.error((result.payload as string) || "Failed to update property");
          }
        } else {
          const result = await dispatch(createProperty(payload));
          if (createProperty.fulfilled.match(result)) {
            toast.success("Property created successfully");
            onSuccess();
          } else {
            toast.error((result.payload as string) || "Failed to create property");
          }
        }
      }
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, "Failed to save property"));
    } finally {
      setLoading(false);
    }
  };

  const SectionHeader = ({ title }: { title: string }) => (
    <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide pt-2 pb-1 border-b">
      {title}
    </h3>
  );

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col flex-1 min-h-0 min-w-0">
        <div className="flex-1 overflow-y-auto overflow-x-hidden min-h-0 min-w-0 px-6 py-4">
          <div className="space-y-6 min-w-0 max-w-full">
        <SectionHeader title="Basic Info" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Title *</FormLabel>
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
                <FormLabel>Slug *</FormLabel>
                <FormControl>
                  <Input {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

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

        <SectionHeader title="Type & Listing" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <FormField
            control={form.control}
            name="property_type"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Property Type *</FormLabel>
                <Select
                  onValueChange={field.onChange}
                  value={field.value || undefined}
                >
                  <FormControl>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent position="popper" sideOffset={4}>
                    <SelectItem value="apartment">Apartment</SelectItem>
                    <SelectItem value="house">House</SelectItem>
                    <SelectItem value="villa">Villa</SelectItem>
                    <SelectItem value="plot">Plot</SelectItem>
                    <SelectItem value="commercial">Commercial</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="listing_type"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Listing Type *</FormLabel>
                <Select
                  onValueChange={field.onChange}
                  value={field.value || undefined}
                >
                  <FormControl>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent position="popper" sideOffset={4}>
                    <SelectItem value="sale">Sale</SelectItem>
                    <SelectItem value="rent">Rent</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="status"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Status *</FormLabel>
                <Select
                  onValueChange={field.onChange}
                  value={field.value || undefined}
                >
                  <FormControl>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent position="popper" sideOffset={4}>
                    <SelectItem value="available">Available</SelectItem>
                    <SelectItem value="sold">Sold</SelectItem>
                    <SelectItem value="rented">Rented</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <SectionHeader title="Location" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="locality_id"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Locality *</FormLabel>
                {localities.length > 0 ? (
                  <Select
                    onValueChange={field.onChange}
                    value={field.value || undefined}
                  >
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select locality" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent position="popper" sideOffset={4}>
                      {localities.map((locality) => (
                        <SelectItem key={locality.id} value={locality.id}>
                          {locality.name} {locality.state ? `(${locality.state})` : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <FormControl>
                    <Input
                      {...field}
                      placeholder="Enter locality ID (UUID)"
                      type="text"
                    />
                  </FormControl>
                )}
                <FormMessage />
                <p className="text-xs text-muted-foreground">
                  Select the locality for this property.
                </p>
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="address"
            render={({ field }) => (
              <FormItem className="sm:col-span-2">
                <FormLabel>Address</FormLabel>
                <FormControl>
                  <Textarea {...field} rows={2} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="landmark"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Landmark</FormLabel>
                <FormControl>
                  <Input {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <SectionHeader title="Pricing" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <FormField
            control={form.control}
            name="price"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Price *</FormLabel>
                <FormControl>
                  <Input type="number" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="rent_amount"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Rent Amount</FormLabel>
                <FormControl>
                  <Input type="number" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="maintenance_charges"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Maintenance Charges</FormLabel>
                <FormControl>
                  <Input type="number" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="security_deposit"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Security Deposit</FormLabel>
                <FormControl>
                  <Input type="number" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <SectionHeader title="Property Specs" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <FormField
            control={form.control}
            name="bedrooms"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Bedrooms</FormLabel>
                <FormControl>
                  <Input type="number" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="bathrooms"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Bathrooms</FormLabel>
                <FormControl>
                  <Input type="number" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="area_sqft"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Area (sqft)</FormLabel>
                <FormControl>
                  <Input type="number" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="property_age_years"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Property Age (years)</FormLabel>
                <FormControl>
                  <Input type="number" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="floor_number"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Floor Number</FormLabel>
                <FormControl>
                  <Input type="number" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="total_floors"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Total Floors</FormLabel>
                <FormControl>
                  <Input type="number" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="furnishing_status"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Furnishing Status</FormLabel>
                <FormControl>
                  <Select onValueChange={field.onChange} value={field.value || ""}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select furnishing status" />
                    </SelectTrigger>
                    <SelectContent position="popper" sideOffset={4}>
                      <SelectItem value="furnished">Furnished</SelectItem>
                      <SelectItem value="semi-furnished">Semi-Furnished</SelectItem>
                      <SelectItem value="unfurnished">Unfurnished</SelectItem>
                    </SelectContent>
                  </Select>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="facing"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Facing</FormLabel>
                <FormControl>
                  <Select onValueChange={field.onChange} value={field.value || ""}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select facing" />
                    </SelectTrigger>
                    <SelectContent position="popper" sideOffset={4}>
                      <SelectItem value="north">North</SelectItem>
                      <SelectItem value="south">South</SelectItem>
                      <SelectItem value="east">East</SelectItem>
                      <SelectItem value="west">West</SelectItem>
                      <SelectItem value="north-east">North-East</SelectItem>
                      <SelectItem value="north-west">North-West</SelectItem>
                      <SelectItem value="south-east">South-East</SelectItem>
                      <SelectItem value="south-west">South-West</SelectItem>
                    </SelectContent>
                  </Select>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <SectionHeader title="Rent & Lease" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="available_from"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Available From</FormLabel>
                <FormControl>
                  <Input type="date" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="lease_duration_months"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Lease Duration (months)</FormLabel>
                <FormControl>
                  <Input type="number" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <SectionHeader title="Parking & Ownership" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="parking_available"
            render={({ field }) => (
              <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                <div className="space-y-0.5">
                  <FormLabel>Parking Available</FormLabel>
                </div>
                <FormControl>
                  <input
                    type="checkbox"
                    checked={field.value || false}
                    onChange={(e) => field.onChange(e.target.checked)}
                    className="h-4 w-4 rounded border-gray-300"
                  />
                </FormControl>
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="parking_count"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Parking Count</FormLabel>
                <FormControl>
                  <Input type="number" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="ownership_type"
            render={({ field }) => (
              <FormItem className="min-w-0">
                <FormLabel>Ownership Type</FormLabel>
                <FormControl>
                  <Select onValueChange={field.onChange} value={field.value || ""}>
                    <SelectTrigger className="w-full min-w-0">
                      <SelectValue placeholder="Select ownership type" />
                    </SelectTrigger>
                    <SelectContent position="popper" sideOffset={4}>
                      <SelectItem value="freehold">Freehold</SelectItem>
                      <SelectItem value="leasehold">Leasehold</SelectItem>
                      <SelectItem value="cooperative">Cooperative</SelectItem>
                    </SelectContent>
                  </Select>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="rera_number"
            render={({ field }) => (
              <FormItem>
                <FormLabel>RERA Number</FormLabel>
                <FormControl>
                  <Input {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <SectionHeader title="Contact" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 min-w-0">
          <FormField
            control={form.control}
            name="contact_name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Contact Name</FormLabel>
                <FormControl>
                  <Input {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="contact_phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Contact Phone *</FormLabel>
                <FormControl>
                  <Input {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="contact_email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Contact Email</FormLabel>
                <FormControl>
                  <Input type="email" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <SectionHeader title="Amenities" />
        <FormField
          control={form.control}
          name="amenities"
          render={({ field }) => {
            const [inputValue, setInputValue] = useState("");
            // Ensure field.value is always an array
            const amenities = (() => {
              const value: any = field.value;
              if (!value) return [];
              if (Array.isArray(value)) return value as string[];
              // If it's a string, try to parse it
              if (typeof value === "string") {
                const str = String(value).trim();
                if (str.startsWith("{") && str.endsWith("}")) {
                  // PostgreSQL array format
                  const cleaned = str.slice(1, -1);
                  return cleaned
                    .split(",")
                    .map((item) => item.trim().replace(/^"|"$/g, ""))
                    .filter((item) => item.length > 0);
                }
                // Comma-separated string
                return str.split(",").map((item) => item.trim()).filter((item) => item.length > 0);
              }
              return [];
            })();

            const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
              if ((e.key === "," || e.key === "Enter") && inputValue.trim()) {
                e.preventDefault();
                const trimmedValue = inputValue.trim();
                if (trimmedValue && !amenities.includes(trimmedValue)) {
                  field.onChange([...amenities, trimmedValue]);
                  setInputValue("");
                } else if (trimmedValue) {
                  // Already exists, just clear input
                  setInputValue("");
                }
              } else if (e.key === "Backspace" && inputValue === "" && amenities.length > 0) {
                // Remove last amenity when backspace is pressed on empty input
                field.onChange(amenities.slice(0, -1));
              }
            };

            const removeAmenity = (amenityToRemove: string) => {
              field.onChange(amenities.filter((a) => a !== amenityToRemove));
            };

            return (
              <FormItem className="min-w-0">
                <FormLabel>Amenities *</FormLabel>
                <FormControl>
                  <div className="border rounded-lg p-3 min-h-[100px] bg-background focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 min-w-0">
                    {/* Display existing amenities as badges */}
                    {amenities.length > 0 && (
                      <div className="flex flex-wrap gap-2 mb-2 min-w-0">
                        {amenities.map((amenity) => (
                          <Badge
                            key={amenity}
                            variant="secondary"
                            className="px-3 py-1 text-sm flex items-center gap-1.5 shrink-0 max-w-full"
                          >
                            <span className="truncate">{amenity}</span>
                            <button
                              type="button"
                              onClick={() => removeAmenity(amenity)}
                              className="rounded-full hover:bg-destructive/20 p-0.5 transition-colors shrink-0"
                              onMouseDown={(e) => e.preventDefault()}
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </Badge>
                        ))}
                      </div>
                    )}
                    {/* Input for adding new amenities */}
                    <Input
                      type="text"
                      placeholder={
                        amenities.length === 0
                          ? "Type amenity name and press comma or Enter to add (e.g., Parking, Lift, Security)"
                          : "Add another amenity..."
                      }
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value)}
                      onKeyDown={handleKeyDown}
                      className="border-0 focus-visible:ring-0 focus-visible:ring-offset-0 p-0 h-auto min-w-0"
                    />
                  </div>
                </FormControl>
                <FormMessage />
                <div className="flex flex-col gap-1 mt-1.5">
                  <p className="text-xs text-muted-foreground">
                    Type amenity name and press comma (,) or Enter to add. Click X on badge to remove.
                  </p>
                  {amenities.length > 0 && (
                    <p className="text-xs font-medium text-primary">
                      {amenities.length} amenit{amenities.length === 1 ? "y" : "ies"}
                    </p>
                  )}
                </div>
              </FormItem>
            );
          }}
        />

        <SectionHeader title="Images" />
        <div className="space-y-4 min-w-0">
          <FormField
            control={form.control}
            name="featured_image"
            render={({ field }) => {
              const hasFeatured = featuredImageFile || field.value;
              const previewSrc = featuredImageFile ? featuredImagePreview : field.value;
              const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
                setFeaturedImageError(null);
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
                  setFeaturedImageError("Invalid format. Use JPEG, PNG, WebP or GIF.");
                  toast.error("Invalid image format");
                  return;
                }
                if (file.size > MAX_IMAGE_SIZE_MB * 1024 * 1024) {
                  setFeaturedImageError(`File too large. Max ${MAX_IMAGE_SIZE_MB}MB.`);
                  toast.error(`Image must be under ${MAX_IMAGE_SIZE_MB}MB`);
                  return;
                }
                try {
                  setFeaturedImageLoading(true);
                  await validateLocalImage(file);
                  setFeaturedImageFile(file);
                  field.onChange("");
                } catch (err) {
                  setFeaturedImageFile(null);
                  setFeaturedImagePreview(null);
                  setFeaturedImageError("This image could not be previewed. Try another file.");
                  toast.error("Failed to preview image");
                } finally {
                  setFeaturedImageLoading(false);
                }
              };
              return (
                <FormItem>
                  <FormLabel>Featured Image</FormLabel>
                  <FormControl>
                    <div className="space-y-2">
                      {!hasFeatured && (
                        <input
                          type="file"
                          accept={ACCEPTED_IMAGE_TYPES.join(",")}
                          onChange={handleFileChange}
                          className="block w-full max-w-xs text-sm text-foreground file:mr-3 file:cursor-pointer file:rounded-md file:border file:border-input file:bg-background file:px-3 file:py-2 file:text-sm file:font-medium"
                        />
                      )}
                      {!hasFeatured && featuredImageLoading && (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
                          <span className="animate-pulse">Preparing preview...</span>
                        </div>
                      )}
                      {hasFeatured && previewSrc && (
                        <div className="relative w-full max-w-xs aspect-video shrink-0 rounded-lg overflow-hidden border bg-muted group">
                          <img
                            src={previewSrc}
                            alt="Featured"
                            className="w-full h-full object-cover"
                            onError={() => {
                              setFeaturedImageError("Preview could not be displayed.");
                              setFeaturedImagePreview(null);
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setFeaturedImageFile(null);
                              setFeaturedImagePreview(null);
                              setFeaturedImageError(null);
                              setFeaturedImageLoading(false);
                              field.onChange("");
                            }}
                            className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity"
                            title="Remove"
                          >
                            <X className="h-5 w-5" />
                          </button>
                        </div>
                      )}
                      {hasFeatured && featuredImageLoading && !featuredImageError && (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground py-4">
                          <span className="animate-pulse">Loading preview...</span>
                        </div>
                      )}
                      {hasFeatured && featuredImageError && (
                        <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
                          {featuredImageError}
                          <span className="block mt-1 text-muted-foreground">Remove and try another image.</span>
                        </div>
                      )}
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              );
            }}
          />
          <FormField
            control={form.control}
            name="images"
            render={({ field }) => {
              const existingUrls = (field.value || "").split(",").map((s) => s.trim()).filter(Boolean);
              const allItemsCount = existingUrls.length + imagesFiles.length;

              const removeExistingUrl = (urlToRemove: string) => {
                field.onChange(existingUrls.filter((u) => u !== urlToRemove).join(","));
              };

              const ImageThumb = ({
                src,
                label,
                onRemove,
              }: { src?: string; label: string; onRemove: () => void }) => {
                return (
                  <div className="relative size-24 shrink-0 rounded-md overflow-hidden border bg-muted group">
                    {src ? (
                      <img
                        src={src}
                        alt={label}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src =
                            "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='80'%3E%3Crect fill='%23e5e7eb' width='80' height='80'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%239ca3af' font-size='8'%3E?%3C/text%3E%3C/svg%3E";
                        }}
                      />
                    ) : (
                      <div className="w-full h-full bg-muted/50 animate-pulse" />
                    )}
                    <button
                      type="button"
                      onClick={onRemove}
                      className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity"
                      title="Remove"
                    >
                      <X className="h-4 w-4" />
                    </button>
                    <span className="absolute bottom-0 left-0 right-0 text-[9px] text-white bg-black/60 px-1 truncate">
                      {label}
                    </span>
                  </div>
                );
              };

              return (
                <FormItem>
                  <FormLabel>Gallery Images ({allItemsCount}/20)</FormLabel>
                  <FormControl>
                    <div className="space-y-2 min-w-0">
                      <div className="flex gap-2 flex-wrap">
                        <label className="inline-flex cursor-pointer shrink-0">
                          <input
                            type="file"
                            accept="image/*"
                            multiple
                            // className="sr-only"
                            onChange={(e) => {
                              const files = Array.from(e.target.files || []);
                              if (files.length) setImagesFiles((prev) => [...prev, ...files].slice(0, 20));
                              e.target.value = "";
                            }}
                          />
                          <span className="inline-flex items-center justify-center rounded-md border border-input bg-background px-3 py-1.5 text-sm font-medium ring-offset-background hover:bg-accent hover:text-accent-foreground">
                            Add images
                          </span>
                        </label>
                        {/* {allItemsCount > 0 && (
                          <span className="text-xs text-muted-foreground self-center">
                            Hover to remove · 2 rows · Scroll →
                          </span>
                        )} */}
                      </div>
                      {allItemsCount > 0 && (
                        <div className="w-full min-w-0 overflow-x-auto overflow-y-hidden rounded-lg border bg-muted/30 p-2">
                          <div className="grid grid-rows-2 grid-flow-col gap-2 w-max">
                            {existingUrls.map((url, i) => (
                              <ImageThumb
                                key={`url-${i}`}
                                src={url}
                                label="Existing"
                                onRemove={() => removeExistingUrl(url)}
                              />
                            ))}
                            {imagesFiles.map((file, i) => (
                              <ImageThumb
                                key={`file-${i}`}
                                src={imagesPreviews[i]}
                                label={file.name.length > 12 ? file.name.slice(0, 10) + "…" : file.name}
                                onRemove={() => setImagesFiles((prev) => prev.filter((_, j) => j !== i))}
                              />
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              );
            }}
          />
        </div>

        <SectionHeader title="Settings" />
        <div className="flex flex-wrap gap-4">
          <FormField
            control={form.control}
            name="is_featured"
            render={({ field }) => (
              <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                <FormControl>
                  <input
                    type="checkbox"
                    checked={field.value}
                    onChange={field.onChange}
                  />
                </FormControl>
                <FormLabel>Featured</FormLabel>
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
        </div>

          </div>
        </div>
        <div className="shrink-0 border-t bg-background px-6 py-4 flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onSuccess}>
            Cancel
          </Button>
          <Button type="submit" disabled={loading}>
            {loading ? "Saving..." : property ? "Update" : "Create"}
          </Button>
        </div>
      </form>
    </Form>
  );
}