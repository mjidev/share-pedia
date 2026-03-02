"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ExternalLink, ImageIcon, Upload, Loader2 } from "lucide-react";
import { createLinkPost, createImagePost } from "@/actions/post.actions";
import { toast } from "sonner";

export default function NewPostPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-bold">Create New Post</h1>

      <Tabs defaultValue="link">
        <TabsList className="mb-4 w-full">
          <TabsTrigger value="link" className="flex-1">
            <ExternalLink className="mr-2 h-4 w-4" />
            Share a Link
          </TabsTrigger>
          <TabsTrigger value="image" className="flex-1">
            <ImageIcon className="mr-2 h-4 w-4" />
            Share an Image
          </TabsTrigger>
        </TabsList>

        <TabsContent value="link">
          <LinkPostForm />
        </TabsContent>
        <TabsContent value="image">
          <ImagePostForm />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function LinkPostForm() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [url, setUrl] = useState("");
  const [visibility, setVisibility] = useState<"PUBLIC" | "PRIVATE">("PUBLIC");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      try {
        await createLinkPost({ title, description, url, visibility });
        toast.success("Link shared successfully!");
        router.push("/dashboard");
      } catch {
        toast.error("Failed to create post");
      }
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Share a Link</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="link-title">Title</Label>
            <Input
              id="link-title"
              placeholder="Give your link a title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              maxLength={200}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="link-url">URL</Label>
            <Input
              id="link-url"
              type="url"
              placeholder="https://example.com"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="link-desc">Description (optional)</Label>
            <Textarea
              id="link-desc"
              placeholder="What makes this link worth sharing?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={1000}
              rows={3}
            />
          </div>
          <div className="space-y-2">
            <Label>Visibility</Label>
            <Select value={visibility} onValueChange={(v) => setVisibility(v as "PUBLIC" | "PRIVATE")}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="PUBLIC">Public</SelectItem>
                <SelectItem value="PRIVATE">Private</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Share Link
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function ImagePostForm() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState<"PUBLIC" | "PRIVATE">("PUBLIC");
  const [imageUrl, setImageUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error("File must be less than 5MB");
      return;
    }

    setPreview(URL.createObjectURL(file));
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/uploads", { method: "POST", body: formData });
      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error || "Upload failed");
        setPreview(null);
        return;
      }

      setImageUrl(data.url);
      toast.success("Image uploaded");
    } catch {
      toast.error("Upload failed");
      setPreview(null);
    } finally {
      setUploading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!imageUrl) {
      toast.error("Please upload an image first");
      return;
    }
    startTransition(async () => {
      try {
        await createImagePost({ title, description, imageUrl, visibility });
        toast.success("Image shared successfully!");
        router.push("/dashboard");
      } catch {
        toast.error("Failed to create post");
      }
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Share an Image</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Image</Label>
            <div className="rounded-lg border-2 border-dashed p-6 text-center">
              {preview ? (
                <div className="relative mx-auto max-w-sm">
                  <img
                    src={preview}
                    alt="Preview"
                    className="rounded-lg"
                  />
                  {uploading && (
                    <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-black/50">
                      <Loader2 className="h-8 w-8 animate-spin text-white" />
                    </div>
                  )}
                </div>
              ) : (
                <label className="cursor-pointer">
                  <Upload className="mx-auto h-8 w-8 text-muted-foreground" />
                  <p className="mt-2 text-sm text-muted-foreground">
                    Click to upload (JPEG, PNG, WebP, GIF - max 5MB)
                  </p>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              )}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="img-title">Title</Label>
            <Input
              id="img-title"
              placeholder="Give your image a title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              maxLength={200}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="img-desc">Description (optional)</Label>
            <Textarea
              id="img-desc"
              placeholder="Add some context..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={1000}
              rows={3}
            />
          </div>
          <div className="space-y-2">
            <Label>Visibility</Label>
            <Select value={visibility} onValueChange={(v) => setVisibility(v as "PUBLIC" | "PRIVATE")}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="PUBLIC">Public</SelectItem>
                <SelectItem value="PRIVATE">Private</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button type="submit" className="w-full" disabled={isPending || uploading || !imageUrl}>
            {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Share Image
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
