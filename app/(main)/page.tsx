import { getPosts } from "@/actions/post.actions";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { PostCard } from "@/components/posts/post-card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Search, Share2 } from "lucide-react";
import Link from "next/link";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; search?: string; page?: string }>;
}) {
  const params = await searchParams;
  const type = (params.type as "LINK" | "IMAGE" | "ALL") || "ALL";
  const search = params.search || "";
  const page = parseInt(params.page || "1");

  let userId: string | null = null;
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    userId = session?.user?.id || null;
  } catch {
    // Not logged in
  }

  const { posts, pages } = await getPosts({
    page,
    type,
    search,
    visibility: "PUBLIC",
  });

  // Get loved status for current user
  let lovedPostIds: Set<string> = new Set();
  if (userId) {
    const loves = await prisma.love.findMany({
      where: { userId, postId: { in: posts.map((p) => p.id) } },
      select: { postId: true },
    });
    lovedPostIds = new Set(loves.map((l) => l.postId));
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-8 text-center">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
          <Share2 className="h-7 w-7" />
        </div>
        <h1 className="mb-2 text-3xl font-bold tracking-tight">SharePedia</h1>
        <p className="text-muted-foreground">
          Discover and share important links, screenshots, and resources
        </p>
      </div>

      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <form className="relative w-full sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            name="search"
            placeholder="Search posts..."
            defaultValue={search}
            className="pl-9"
          />
        </form>

        <Tabs defaultValue={type} className="w-full sm:w-auto">
          <TabsList>
            <TabsTrigger value="ALL" asChild>
              <Link href={`/?type=ALL${search ? `&search=${search}` : ""}`}>All</Link>
            </TabsTrigger>
            <TabsTrigger value="LINK" asChild>
              <Link href={`/?type=LINK${search ? `&search=${search}` : ""}`}>Links</Link>
            </TabsTrigger>
            <TabsTrigger value="IMAGE" asChild>
              <Link href={`/?type=IMAGE${search ? `&search=${search}` : ""}`}>Images</Link>
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {posts.length === 0 ? (
        <div className="py-20 text-center">
          <p className="text-lg text-muted-foreground">No posts found</p>
          <p className="text-sm text-muted-foreground">
            Be the first to share something!
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              isLoved={lovedPostIds.has(post.id)}
              isLoggedIn={!!userId}
            />
          ))}
        </div>
      )}

      {pages > 1 && (
        <div className="mt-8 flex justify-center gap-2">
          {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
            <Link
              key={p}
              href={`/?page=${p}&type=${type}${search ? `&search=${search}` : ""}`}
              className={`rounded-md px-3 py-1.5 text-sm ${
                p === page
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary hover:bg-secondary/80"
              }`}
            >
              {p}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
