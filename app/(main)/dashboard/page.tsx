import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getPosts } from "@/actions/post.actions";
import { prisma } from "@/lib/prisma";
import { PostCard } from "@/components/posts/post-card";
import { Button } from "@/components/ui/button";
import { Plus, LayoutDashboard } from "lucide-react";
import Link from "next/link";
import { DeletePostButton } from "@/components/posts/delete-post-button";
import { VisibilityToggle } from "@/components/posts/visibility-toggle";
import { formatCurrency } from "@/lib/utils";

export default async function DashboardPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      walletBalance: true,
      _count: { select: { posts: true, loves: true } },
    },
  });

  const { posts } = await getPosts({
    authorId: session.user.id,
    visibility: "ALL",
    limit: 50,
  });

  const lovedPostIds = new Set(
    (
      await prisma.love.findMany({
        where: { userId: session.user.id, postId: { in: posts.map((p) => p.id) } },
        select: { postId: true },
      })
    ).map((l) => l.postId)
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <LayoutDashboard className="h-5 w-5" />
            <h1 className="text-2xl font-bold">Dashboard</h1>
          </div>
          <p className="text-sm text-muted-foreground">
            Welcome back, {session.user.name}
          </p>
        </div>
        <Button asChild>
          <Link href="/dashboard/new">
            <Plus className="mr-1 h-4 w-4" />
            New Post
          </Link>
        </Button>
      </div>

      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border bg-card p-4">
          <p className="text-sm text-muted-foreground">Balance</p>
          <p className="text-2xl font-bold">
            {formatCurrency(user?.walletBalance?.toString() || "0")}
          </p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <p className="text-sm text-muted-foreground">Total Posts</p>
          <p className="text-2xl font-bold">{user?._count.posts || 0}</p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <p className="text-sm text-muted-foreground">Given Loves</p>
          <p className="text-2xl font-bold">{user?._count.loves || 0}</p>
        </div>
      </div>

      {posts.length === 0 ? (
        <div className="py-20 text-center">
          <p className="text-lg text-muted-foreground">No posts yet</p>
          <Button asChild className="mt-4">
            <Link href="/dashboard/new">Create your first post</Link>
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              isLoved={lovedPostIds.has(post.id)}
              isLoggedIn={true}
              showVisibility={true}
              actions={
                <div className="flex items-center gap-1">
                  <VisibilityToggle postId={post.id} visibility={post.visibility} />
                  <DeletePostButton postId={post.id} />
                </div>
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
