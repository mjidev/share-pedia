import Link from "next/link";
import Image from "next/image";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { LoveButton } from "@/components/posts/love-button";
import { ExternalLink, ImageIcon, Lock } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { getInitials } from "@/lib/utils";

interface PostCardProps {
  post: {
    id: string;
    type: string;
    title: string;
    description?: string | null;
    url?: string | null;
    imageUrl?: string | null;
    visibility: string;
    loveCount: number;
    createdAt: Date;
    author: {
      id: string;
      name: string;
      image?: string | null;
    };
  };
  isLoved?: boolean;
  isLoggedIn: boolean;
  showVisibility?: boolean;
  actions?: React.ReactNode;
}

export function PostCard({
  post,
  isLoved = false,
  isLoggedIn,
  showVisibility = false,
  actions,
}: PostCardProps) {
  return (
    <Card className="group overflow-hidden transition-shadow hover:shadow-md">
      {post.type === "IMAGE" && post.imageUrl && (
        <Link href={`/post/${post.id}`}>
          <div className="relative aspect-video overflow-hidden bg-muted">
            <Image
              src={post.imageUrl}
              alt={post.title}
              fill
              className="object-cover transition-transform group-hover:scale-105"
            />
          </div>
        </Link>
      )}

      <CardContent className="p-4">
        <div className="mb-2 flex items-start justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {post.type === "LINK" ? (
              <ExternalLink className="h-4 w-4 shrink-0 text-muted-foreground" />
            ) : (
              <ImageIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
            )}
            {showVisibility && post.visibility === "PRIVATE" && (
              <Lock className="h-3.5 w-3.5 text-muted-foreground" />
            )}
          </div>
          {showVisibility && (
            <Badge variant={post.visibility === "PUBLIC" ? "secondary" : "outline"} className="text-xs">
              {post.visibility}
            </Badge>
          )}
        </div>

        <Link href={`/post/${post.id}`}>
          <h3 className="mb-1 line-clamp-2 font-semibold leading-tight hover:underline">
            {post.title}
          </h3>
        </Link>

        {post.description && (
          <p className="mb-3 line-clamp-2 text-sm text-muted-foreground">
            {post.description}
          </p>
        )}

        {post.type === "LINK" && post.url && (
          <a
            href={post.url}
            target="_blank"
            rel="noopener noreferrer"
            className="mb-3 block truncate text-sm text-blue-600 hover:underline dark:text-blue-400"
          >
            {post.url}
          </a>
        )}
      </CardContent>

      <CardFooter className="flex items-center justify-between border-t px-4 py-3">
        <div className="flex items-center gap-2">
          <Avatar className="h-6 w-6">
            <AvatarImage src={post.author.image || ""} />
            <AvatarFallback className="text-[10px]">
              {getInitials(post.author.name)}
            </AvatarFallback>
          </Avatar>
          <div className="flex flex-col">
            <span className="text-xs font-medium">{post.author.name}</span>
            <span className="text-[10px] text-muted-foreground">
              {formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <LoveButton
            postId={post.id}
            initialCount={post.loveCount}
            initialIsLoved={isLoved}
            isLoggedIn={isLoggedIn}
          />
          {actions}
        </div>
      </CardFooter>
    </Card>
  );
}
