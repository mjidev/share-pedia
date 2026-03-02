import { getPostById } from "@/actions/post.actions";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import Image from "next/image";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { LoveButton } from "@/components/posts/love-button";
import { ExternalLink, ArrowLeft, Calendar } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { getInitials } from "@/lib/utils";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default async function PostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const post = await getPostById(id);

  if (!post) notFound();

  let isLoggedIn = false;
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    isLoggedIn = !!session;
  } catch {
    // Not logged in
  }

  // Don't show private posts to non-owners
  if (post.visibility === "PRIVATE") {
    let userId: string | null = null;
    try {
      const session = await auth.api.getSession({ headers: await headers() });
      userId = session?.user?.id || null;
    } catch {}
    if (userId !== post.authorId) notFound();
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Button variant="ghost" size="sm" asChild className="mb-4">
        <Link href="/">
          <ArrowLeft className="mr-1 h-4 w-4" />
          Back
        </Link>
      </Button>

      <Card>
        {post.type === "IMAGE" && post.imageUrl && (
          <div className="relative aspect-video overflow-hidden rounded-t-lg bg-muted">
            <Image
              src={post.imageUrl}
              alt={post.title}
              fill
              className="object-contain"
            />
          </div>
        )}

        <CardContent className="p-6">
          <div className="mb-4 flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2">
                <Badge variant="secondary">{post.type}</Badge>
                <Badge variant={post.visibility === "PUBLIC" ? "outline" : "secondary"}>
                  {post.visibility}
                </Badge>
              </div>
              <h1 className="mt-3 text-2xl font-bold">{post.title}</h1>
            </div>
            <LoveButton
              postId={post.id}
              initialCount={post.loveCount}
              initialIsLoved={post.isLoved}
              isLoggedIn={isLoggedIn}
            />
          </div>

          {post.description && (
            <p className="mb-4 whitespace-pre-wrap text-muted-foreground">
              {post.description}
            </p>
          )}

          {post.type === "LINK" && post.url && (
            <a
              href={post.url}
              target="_blank"
              rel="noopener noreferrer"
              className="mb-4 inline-flex items-center gap-1.5 rounded-md bg-blue-50 px-3 py-2 text-sm text-blue-700 hover:bg-blue-100 dark:bg-blue-950 dark:text-blue-300 dark:hover:bg-blue-900"
            >
              <ExternalLink className="h-4 w-4" />
              {post.url}
            </a>
          )}

          <div className="mt-6 flex items-center gap-3 border-t pt-4">
            <Avatar className="h-10 w-10">
              <AvatarImage src={post.author.image || ""} />
              <AvatarFallback>{getInitials(post.author.name)}</AvatarFallback>
            </Avatar>
            <div>
              <p className="font-medium">{post.author.name}</p>
              <div className="flex items-center gap-1 text-sm text-muted-foreground">
                <Calendar className="h-3.5 w-3.5" />
                {formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
