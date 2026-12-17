import ModulePage from "@/components/ModulePage";
import { createClient } from "@/lib/supabase/server";
import { addPostComment, togglePostLike } from "@/app/module-actions";
import DeviceMedia from "@/components/DeviceMedia";
import PostComposer from "@/components/PostComposer";

export default async function PostsPage() {
  const supabase = await createClient();
  const { data: posts } = await supabase
    .from("posts")
    .select("id,user_id,body,image_url,created_at,profiles(name),post_likes(user_id),post_comments(id,body,profiles(name))")
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(30);
  const { data: { user } } = await supabase.auth.getUser();
  return (
    <ModulePage active="/posts" title="Posts" description="Share updates with the MUDZI community.">
      <PostComposer />
      <div className="post-feed" style={{ marginTop: "2rem" }}>
        {posts?.map((post) => {
          const liked = post.post_likes?.some((like) => like.user_id === user.id);
          return (
            <article className="post-card" key={post.id}>
              <h3>{post.profiles?.name || "MUDZI member"}</h3>
              <p>{post.body}</p>
              {post.image_url && <DeviceMedia src={post.image_url} storageKey={post.image_url} kind={/\.(mp4|webm)$/i.test(post.image_url) ? "video" : "image"} alt="" />}
              <div className="button-row">
                <form action={togglePostLike}><input type="hidden" name="post_id" value={post.id} /><button className="btn secondary" type="submit">{liked ? "Unlike" : "Like"} · {post.post_likes?.length || 0}</button></form>
              </div>
              <div className="comments">
                {post.post_comments?.map((comment) => <p key={comment.id}><strong>{comment.profiles?.name || "Member"}:</strong> {comment.body}</p>)}
                <form action={addPostComment} className="comment-form"><input type="hidden" name="post_id" value={post.id} /><input name="body" placeholder="Write a comment..." required /><button className="btn" type="submit">Comment</button></form>
              </div>
            </article>
          );
        })}
      </div>
    </ModulePage>
  );
}
